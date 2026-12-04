"""Native behavior tests for the exact Python grader embedded in the worker."""
import importlib.util
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parent.parent
spec=importlib.util.spec_from_file_location('grader',ROOT/'python-grader.py')
grader=importlib.util.module_from_spec(spec);spec.loader.exec_module(grader)
BANK=json.loads((ROOT/'tests/legacy_coding_fixture.json').read_text())['questions']
TASKS={q['id']:q for q in BANK if q['type']=='code'}
checks=[]
def check(value,label):
    if not value:raise AssertionError(label)
    checks.append(label);print('PASS:',label,flush=True)
def evaluate(qid,source,mode='check',options=None):
    return grader.evaluate({'item':TASKS[qid],'source':source,'mode':mode,'options':options or {},'seed':18473})

counts={'q27':8,'q28':13,'q29':14,'q30':15}
for qid,total in counts.items():
    result=evaluate(qid,TASKS[qid]['solution'])
    check(result['correct'] and result['passed']==total and result['total']==total,
          f'{qid}: PDF answer guide passes all {total} topic-specific checks')

alternatives={
'q27':'''def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)
print(factorial(5))''',
'q28':'''numbers = (10, 20, 30, 40, 50)
print(numbers[len(numbers) - 1])
print(numbers[0:3])
total = 0
for value in numbers:
    total += value
print(total)''',
'q29':'''values = [1, 2, 2, 3, 4, 4]
items = set(values)
items.add(5)
items.remove(1)
print(len(items))
print(3 in items)''',
'q30':'''students = {"ID01": "John", "ID02": "Peter"}
students.update({"ID03": "Mia"})
students["ID01"] = "John Smith"
students.pop("ID02")
print(students.get("ID04"))
print(len(students))'''
}
for qid,source in alternatives.items():
    result=evaluate(qid,source)
    check(result['correct'],f'{qid}: valid alternative Python implementation passes')

bad=[
('q27','def factorial(n):\n    return 120\nprint(factorial(5))','sample-specific answer is rejected'),
('q27','def factorial(n):\n    if n == 0: return 1\n    result=1\n    for value in range(1,n+1): result *= value\n    return result','correct iterative factorial is rejected because Q27 requests recursion'),
('q28','numbers = (10, 20, 30, 40, 50)\nprint(numbers[-1])\nprint(numbers[:3])\nprint(150)','fixed sample sum fails changed tuples'),
('q28','numbers = (10, 20, 30, 40, 50)\nprint(50)\nprint((10, 20, 30))\nprint(150)','hard-coded sample outputs fail changed tuples'),
('q28','numbers = (10, 20, 30, 40, 50)\nprint(numbers[-1])\nprint(tuple(numbers[i] for i in range(3)))\nprint(sum(numbers))','correct values without slice syntax fail the slice requirement'),
('q28','numbers = (10, 20, 30, 40, 50)\nnumbers = (0,)\nprint(numbers[-1])\nprint(numbers[:3])\nprint(sum(numbers))','tuple mutation or replacement is rejected'),
('q29','values = [1, 2, 2, 3, 4, 4]\nitems = set(values)\nitems.add(5)\nitems.remove(1)\nprint(4)\nprint(True)','fixed set outputs fail varied lists'),
('q30','students = {"ID01": "John", "ID02": "Peter"}\nstudents["ID03"] = "Mia"\nstudents["ID01"] = "John Smith"\nstudents.pop("ID02")\nprint(students["ID04"])\nprint(2)','unsafe missing-key lookup is rejected'),
('q30','students = {"ID01": "John", "ID02": "Peter"}\nstudents["ID03"] = "Mia"\nstudents["ID01"] = "John Smith"\ndel students["ID02"]\nprint(students.get("ID04"))\nprint(len(students))','deletion without the required pop() is rejected')
]
for qid,source,label in bad:
    result=evaluate(qid,source)
    check(not result['correct'],f'{qid}: {label}')

check(evaluate('q27',alternatives['q27'],'run',{'sampleInput':5})['output'].endswith('factorial(5) -> 120'),'Q27 RUN SAMPLE evaluates the entered integer')
check(evaluate('q27',alternatives['q27'],'run',{'sampleInput':-1})['error'] is not None,'Q27 RUN SAMPLE rejects negative inputs')
check(evaluate('q28','print(input())','file',{'stdin':'tuple-input'})['output']=='tuple-input','RUN FILE passes optional stdin to input()')
file_result=evaluate('q28','print("hello")','file')
check(file_result['correct'] and file_result['output']=='hello','RUN FILE executes a normal Python script')
timeout=evaluate('q28','while True:\n    pass','file')
check(not timeout['correct'] and timeout.get('timedOut',False),'execution budget stops an infinite loop')
print(f'PASS: {len(checks)} native Python grader assertions.')
(ROOT/'tests/real_python_results.json').write_text(json.dumps({'assertions':len(checks),'checks':checks,'taskCheckCounts':counts,'scope':'Exact embedded Python grader on native CPython; Pyodide integration tested separately where available.'},indent=2)+'\n')
