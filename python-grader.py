"""Topic 5 behavior grader for recursion, tuples, sets, and dictionaries.

Student code runs in the separate Pyodide worker. This grader checks the four
PDF tasks using varied inputs and the required observable behavior.
"""
import ast
import builtins
import contextlib
import io
import itertools
import json
import linecache
import random
import re
import sys
import time
import traceback
import types
from collections.abc import Iterable

MAX_SOURCE = 100_000
MAX_OUTPUT = 16_000
MAX_EVENTS = 2_000_000
MAX_SECONDS = 8.0
VALUE_TOKEN = re.compile(r"\{[^{}]*\}|\([^()]*\)|\[[^\[\]]*\]|\b(?:True|False|None)\b|(?<![\w.])[-+]?\d+(?:\.\d+)?(?![\w.])")


class ExecutionLimit(RuntimeError):
    pass


class OutputCapture(io.TextIOBase):
    """Keep output bounded even when a student's program prints in a loop."""
    def __init__(self):
        self.parts = []
        self.size = 0
        self.truncated = False

    def write(self, text):
        text = str(text)
        room = max(0, MAX_OUTPUT - self.size)
        if room:
            piece = text[:room]
            self.parts.append(piece)
            self.size += len(piece)
        if len(text) > room:
            self.truncated = True
        return len(text)

    def flush(self):
        pass

    def getvalue(self):
        value = ''.join(self.parts)
        return value + ('\n[Output truncated at 16,000 characters.]' if self.truncated else '')


@contextlib.contextmanager
def execution_budget():
    old_trace = sys.gettrace()
    start = time.monotonic()
    events = 0

    def trace(frame, event, arg):
        nonlocal events
        events += 1
        if events > MAX_EVENTS:
            raise ExecutionLimit('Execution stopped: too many Python steps. Check your loops or recursion.')
        if events % 256 == 0 and time.monotonic() - start > MAX_SECONDS:
            raise ExecutionLimit('Execution stopped after 8 seconds. Check your loops or recursion.')
        return trace

    sys.settrace(trace)
    try:
        yield
    finally:
        sys.settrace(old_trace)


def cases_for(item, seed=4187):
    """Return the independent inputs used for each PDF coding task."""
    validator = item.get('validator')
    if validator == 'factorial-recursive':
        return [('factorial(%d)' % n, n) for n in (0, 1, 2, 3, 4, 5, 7, 10)]
    if validator == 'tuple-operations':
        return [
            ('PDF tuple', (10, 20, 30, 40, 50)),
            ('Changed tuple', (7, -2, 11, 3)),
            ('One-item tuple', (99,)),
        ]
    if validator == 'set-operations':
        return [
            ('PDF list', [1, 2, 2, 3, 4, 4]),
            ('Duplicates without 3', [1, 1, 4, 7]),
            ('Repeated 3', [1, 3, 3, 3]),
            ('Negative values', [1, 0, 0, -2]),
        ]
    if validator == 'dictionary-updates':
        return [
            ('PDF dictionary', {'ID01': 'John', 'ID02': 'Peter'}),
            ('Different names', {'ID01': 'Ava', 'ID02': 'Ben'}),
            ('Preserve another record', {'ID01': 'Ana', 'ID02': 'Leo', 'ID09': 'Zed'}),
        ]
    return []


def _top_level_target(node, name):
    targets = node.targets if isinstance(node, ast.Assign) else [node.target] if isinstance(node, ast.AnnAssign) else []
    return any(isinstance(target, ast.Name) and target.id == name for target in targets)


def _replace_initializer(source, variable, value):
    """Vary a supplied top-level example value while preserving the student's code."""
    tree = ast.parse(source)
    replacement = ast.parse(repr(value), mode='eval').body
    for node in tree.body:
        if _top_level_target(node, variable):
            node.value = replacement
            return ast.fix_missing_locations(tree)
    raise ValueError(f'Keep the supplied top-level {variable} assignment so the checker can test changed examples.')


def _has_method_call(source, method):
    tree = ast.parse(source)
    return any(isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute)
               and node.func.attr == method for node in ast.walk(tree))


def _has_first_three_slice(source):
    tree = ast.parse(source)
    for node in ast.walk(tree):
        if not isinstance(node, ast.Subscript) or not isinstance(node.slice, ast.Slice):
            continue
        lower, upper, step = node.slice.lower, node.slice.upper, node.slice.step
        if (lower is None or isinstance(lower, ast.Constant) and lower.value == 0) and \
                isinstance(upper, ast.Constant) and upper.value == 3 and step is None:
            return True
    return False


def _literal_values(output):
    values = []
    for raw in output.splitlines():
        line = raw.strip()
        if not line:
            continue
        candidates = [line]
        for delimiter in (':', '=', '->'):
            if delimiter in line:
                suffix = line.rsplit(delimiter, 1)[-1].strip()
                if suffix and suffix not in candidates:
                    candidates.insert(0, suffix)
        parsed = False
        for candidate in candidates:
            try:
                values.append(ast.literal_eval(candidate))
                parsed = True
                break
            except (ValueError, SyntaxError, TypeError, RecursionError):
                pass
        if parsed:
            continue
        for token in VALUE_TOKEN.findall(line):
            try:
                values.append(ast.literal_eval(token))
            except (ValueError, SyntaxError, TypeError):
                continue
    return values


def _same_value(actual, expected):
    return type(actual) is type(expected) and actual == expected


def _contains_in_order(values, expected):
    position = 0
    for actual in values:
        if position < len(expected) and _same_value(actual, expected[position]):
            position += 1
    return position == len(expected)


def _json_value(value):
    if isinstance(value, (set, frozenset)):
        return {'type': type(value).__name__, 'values': sorted((_json_value(item) for item in value), key=repr)}
    if isinstance(value, tuple):
        return [_json_value(item) for item in value]
    if isinstance(value, list):
        return [_json_value(item) for item in value]
    if isinstance(value, dict):
        return {str(key): _json_value(item) for key, item in value.items()}
    if value is None or isinstance(value, (str, int, float, bool)):
        return value
    return repr(value)


def _find_function(namespace, name):
    fn = namespace.get(name)
    if not callable(fn):
        raise ValueError(f'Define the required function {name}(n).')
    try:
        import inspect
        inspect.signature(fn).bind(1)
    except (TypeError, ValueError):
        raise ValueError(f'{name} must accept one non-negative integer.')
    return fn


def _call_and_measure_recursion(fn, n):
    code = getattr(fn, '__code__', None)
    if code is None:
        return fn(n), 0
    depth = 0
    maximum = 0
    previous = sys.getprofile()

    def profile(frame, event, arg):
        nonlocal depth, maximum
        if frame.f_code is code:
            if event == 'call':
                depth += 1
                maximum = max(maximum, depth)
            elif event == 'return':
                depth = max(0, depth - 1)

    sys.setprofile(profile)
    try:
        value = fn(n)
    finally:
        sys.setprofile(previous)
    return value, maximum


def _execute(source, item, stdin=''):
    filename = (item.get('functionName') or item.get('fileName') or 'topic5') + '.py'
    linecache.cache[filename] = (len(source), None, source.splitlines(True), filename)
    code = compile(source, filename, 'exec')
    module_name = '__main__'
    old_module = sys.modules.get(module_name)
    old_stdin = sys.stdin
    module = types.ModuleType(module_name)
    namespace = vars(module)
    namespace.update(__file__=filename, __builtins__=dict(vars(builtins)))
    output = OutputCapture()
    try:
        sys.modules[module_name] = module
        sys.stdin = io.StringIO(str(stdin)[:MAX_OUTPUT])
        with contextlib.redirect_stdout(output), contextlib.redirect_stderr(output), execution_budget():
            exec(code, namespace)
        return namespace, output
    finally:
        sys.stdin = old_stdin
        if old_module is None:
            sys.modules.pop(module_name, None)
        else:
            sys.modules[module_name] = old_module


def _test(name, values, expected, actual, passed, error=None):
    row = {'name': name, 'input': _json_value(values), 'expected': _json_value(expected), 'actual': str(actual), 'passed': bool(passed)}
    if error:
        row['error'] = error
    return row


def _evaluate_factorial(item, source, mode, options, seed):
    tests = cases_for(item, seed)
    result_tests = []
    output_preview = ''
    sample = options.get('sampleInput', item.get('sampleInput', 5))
    if mode == 'run':
        if isinstance(sample, bool) or not isinstance(sample, int) or sample < 0 or sample > 100:
            raise ValueError('RUN SAMPLE needs a non-negative whole number from 0 to 100.')
        namespace, captured = _execute(source, item, options.get('stdin', ''))
        fn = _find_function(namespace, item.get('functionName', 'factorial'))
        with execution_budget():
            value, _ = _call_and_measure_recursion(fn, sample)
        return {'correct': True, 'error': None, 'output': captured.getvalue() + ('\n' if captured.getvalue() else '') + f'{fn.__name__}({sample}) -> {value!r}',
                'tests': [], 'passed': 0, 'total': 0, 'executed': True, 'engine': 'CPython'}
    for label, n in tests:
        try:
            namespace, captured = _execute(source, item, options.get('stdin', ''))
            fn = _find_function(namespace, item.get('functionName', 'factorial'))
            with execution_budget():
                actual, depth = _call_and_measure_recursion(fn, n)
            expected = __import__('math').factorial(n)
            passed_value = type(actual) is int and actual == expected
            passed_recursion = n < 2 or depth >= 2
            passed = passed_value and passed_recursion
            shown = repr(actual) + ('' if passed_recursion else ' (no recursive self-call detected)')
            result_tests.append(_test(label, n, expected, shown, passed))
            if not output_preview:
                output_preview = captured.getvalue().strip()
        except ExecutionLimit as exc:
            result_tests.append(_test(label, n, __import__('math').factorial(n), 'ExecutionLimit', False, str(exc)))
        except BaseException as exc:
            result_tests.append(_test(label, n, __import__('math').factorial(n), type(exc).__name__, False, str(exc)))
    return _finish(item, result_tests, output_preview)


def _run_script_case(item, source, variable, values):
    tree = _replace_initializer(source, variable, values)
    code = compile(tree, (item.get('fileName') or variable) + '.py', 'exec')
    module_name = '__main__'
    old_module = sys.modules.get(module_name)
    old_stdin = sys.stdin
    module = types.ModuleType(module_name)
    namespace = vars(module)
    namespace.update(__file__=(item.get('fileName') or variable) + '.py', __builtins__=dict(vars(builtins)))
    output = OutputCapture()
    try:
        sys.modules[module_name] = module
        sys.stdin = io.StringIO('')
        with contextlib.redirect_stdout(output), contextlib.redirect_stderr(output), execution_budget():
            exec(code, namespace)
        return namespace, output.getvalue()
    finally:
        sys.stdin = old_stdin
        if old_module is None:
            sys.modules.pop(module_name, None)
        else:
            sys.modules[module_name] = old_module


def _evaluate_tuple(item, source, seed):
    result_tests = []
    output_preview = ''
    has_slice = _has_first_three_slice(source)
    for label, values in cases_for(item, seed):
        expected = [values[-1], values[:3], sum(values)]
        try:
            namespace, output = _run_script_case(item, source, 'numbers', values)
            printed = _literal_values(output)
            correct_outputs = _contains_in_order(printed, expected)
            unchanged = isinstance(namespace.get('numbers'), tuple) and namespace.get('numbers') == values
            for index, (name, value) in enumerate(zip(('Last item printed', 'First-three slice printed', 'Sum printed'), expected)):
                earlier = _contains_in_order(printed, expected[:index + 1])
                passed = earlier and unchanged and (name != 'First-three slice printed' or has_slice)
                result_tests.append(_test(label + ': ' + name, values, value, printed, passed))
            result_tests.append(_test(label + ': tuple unchanged', values, values, namespace.get('numbers'), unchanged))
            if label == 'PDF tuple':
                result_tests.append(_test('Uses a first-three slice', values, 'slice ending at index 3',
                                          'found' if has_slice else 'not found', has_slice))
            if not output_preview:
                output_preview = output
        except BaseException as exc:
            for name, value in zip(('Last item printed', 'First-three slice printed', 'Sum printed', 'tuple unchanged'), expected + [values]):
                result_tests.append(_test(label + ': ' + name, values, value, type(exc).__name__, False, str(exc)))
    return _finish(item, result_tests, output_preview)


def _evaluate_set(item, source, seed):
    result_tests = []
    output_preview = ''
    has_add = _has_method_call(source, 'add')
    has_remove = _has_method_call(source, 'remove')
    for label, values in cases_for(item, seed):
        expected_set = set(values)
        expected_set.add(5)
        expected_set.discard(1)
        count = len(expected_set)
        member = 3 in expected_set
        try:
            namespace, output = _run_script_case(item, source, 'values', values)
            sets_found = [v for key, v in namespace.items() if key != '__builtins__' and isinstance(v, set)]
            state_ok = any(value == expected_set for value in sets_found)
            printed = _literal_values(output)
            count_ok = any(type(value) is int and value == count for value in printed)
            member_ok = any(type(value) is bool and value is member for value in printed)
            result_tests.append(_test(label + ': final set', values, expected_set, sets_found, state_ok))
            if label == 'PDF list':
                result_tests.append(_test('Uses add()', values, 'add call', 'found' if has_add else 'not found', has_add))
                result_tests.append(_test('Uses remove()', values, 'remove call', 'found' if has_remove else 'not found', has_remove))
            result_tests.append(_test(label + ': printed count', values, count, printed, count_ok))
            result_tests.append(_test(label + ': membership result', values, member, printed, member_ok))
            if not output_preview:
                output_preview = output
        except BaseException as exc:
            for name, expected in (('final set', expected_set), ('printed count', count), ('membership result', member)):
                result_tests.append(_test(label + ': ' + name, values, expected, type(exc).__name__, False, str(exc)))
    return _finish(item, result_tests, output_preview)


def _evaluate_dictionary(item, source, seed):
    result_tests = []
    output_preview = ''
    has_pop = _has_method_call(source, 'pop')
    has_get = _has_method_call(source, 'get')
    for label, initial in cases_for(item, seed):
        expected = dict(initial)
        expected['ID03'] = 'Mia'
        expected['ID01'] = 'John Smith'
        expected.pop('ID02', None)
        count = len(expected)
        try:
            namespace, output = _run_script_case(item, source, 'students', initial)
            dictionaries = [v for key, v in namespace.items() if key != '__builtins__' and isinstance(v, dict)]
            state_ok = any(value == expected for value in dictionaries)
            printed = _literal_values(output)
            none_ok = any(value is None for value in printed)
            count_ok = any(type(value) is int and value == count for value in printed)
            result_tests.extend([
                _test(label + ': final records', initial, expected, dictionaries, state_ok),
                _test(label + ': uses pop()', initial, 'pop call', 'found' if has_pop else 'not found', has_pop),
                _test(label + ': uses get()', initial, 'get call', 'found' if has_get else 'not found', has_get),
                _test(label + ': safe missing lookup printed', initial, None, printed, none_ok),
                _test(label + ': final count printed', initial, count, printed, count_ok),
            ])
            if not output_preview:
                output_preview = output
        except BaseException as exc:
            for name, expected_value in (('final records', expected), ('uses pop()', 'pop call'), ('uses get()', 'get call'), ('safe missing lookup printed', None), ('final count printed', count)):
                result_tests.append(_test(label + ': ' + name, initial, expected_value, type(exc).__name__, False, str(exc)))
    return _finish(item, result_tests, output_preview)


def _finish(item, tests, output=''):
    passed = sum(int(test['passed']) for test in tests)
    total = len(tests)
    correct = total > 0 and passed == total
    topic = item.get('topic', 'Python')
    summary = f'{passed} / {total} behavior checks passed for {topic}.'
    first_failed = next((test for test in tests if not test['passed']), None)
    if first_failed:
        summary += f"\nFirst failing check: {first_failed['name']}\nExpected: {first_failed['expected']!r}\nActual: {first_failed['actual']}"
        if first_failed.get('error'):
            summary += '\n' + first_failed['error']
    if output:
        summary += '\n\nProgram output:\n' + output[:MAX_OUTPUT]
    return {'correct': correct, 'error': None, 'output': summary, 'tests': tests, 'passed': passed, 'total': total, 'engine': 'CPython', 'pythonVersion': sys.version.split()[0]}


def evaluate(payload):
    item = payload.get('item') or {}
    source = payload.get('source', '')
    mode = payload.get('mode', 'check')
    options = payload.get('options') or {}
    result = {'correct': False, 'error': None, 'output': '', 'tests': [], 'passed': 0,
              'total': 0, 'engine': 'CPython', 'pythonVersion': sys.version.split()[0]}
    if not isinstance(source, str) or len(source) > MAX_SOURCE:
        result.update(error='Keep the source under 100,000 characters.', errorKind='SourceLimit')
        return result
    if mode not in ('file', 'run', 'check'):
        result.update(error='Unknown execution mode.', infrastructureError=True)
        return result
    validator = item.get('validator')
    try:
        if mode == 'file':
            _, captured = _execute(source, item, options.get('stdin', ''))
            result.update(correct=True, output=captured.getvalue().rstrip(), executed=True)
            return result
        if validator == 'factorial-recursive':
            if mode == 'run':
                return _evaluate_factorial(item, source, mode, options, payload.get('seed', 4187))
            return _evaluate_factorial(item, source, 'check', options, payload.get('seed', 4187))
        if mode == 'run':
            _, captured = _execute(source, item, options.get('stdin', ''))
            result.update(correct=True, output=captured.getvalue().rstrip(), executed=True)
            return result
        if validator == 'tuple-operations':
            return _evaluate_tuple(item, source, payload.get('seed', 4187))
        if validator == 'set-operations':
            return _evaluate_set(item, source, payload.get('seed', 4187))
        if validator == 'dictionary-updates':
            return _evaluate_dictionary(item, source, payload.get('seed', 4187))
        result.update(error='Unknown coding-question validator.', errorKind='ValidatorError', infrastructureError=True)
        return result
    except BaseException as exc:
        if isinstance(exc, SyntaxError):
            error, line = ''.join(traceback.format_exception_only(type(exc), exc)).rstrip(), exc.lineno
        else:
            frames = traceback.extract_tb(exc.__traceback__)
            filename = (item.get('functionName') or item.get('fileName') or 'topic5') + '.py'
            visible = [frame for frame in frames if frame.filename == filename]
            error = ('Traceback (most recent call last):\n' + ''.join(traceback.format_list(visible))) if visible else ''
            error += ''.join(traceback.format_exception_only(type(exc), exc))
            line = visible[-1].lineno if visible else None
        result.update(error=error.rstrip(), errorLine=line, errorKind=type(exc).__name__, output='', correct=False,
                      timedOut=isinstance(exc, ExecutionLimit))
        return result


def _bb_evaluate_json(payload_json):
    return json.dumps(evaluate(json.loads(payload_json)), ensure_ascii=False)
