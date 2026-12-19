import unittest
from engine import KB, decide, REVIEW
from test_engine import scenario
from conversation import FIELDS, turn
import json

class RegisterChecks(unittest.TestCase):
    def test_all_cases(self):
        codes=set()
        for k,c in KB['cases'].items():
            with self.subTest(case=k):
                self.assertNotIn(c['rule'],codes)
                codes.add(c['rule'])
                self.assertEqual(set(FIELDS[k]),set(c['questions'])-{'scope'})
                data=scenario(k)
                result=decide(data)
                self.assertEqual(result['action'],c['action'])
                self.assertEqual(bool(result['sites']),not c.get('inspection') and k!='battery')
                if k!='battery':
                    for model in ('Other','Unknown'):
                        self.assertEqual(decide(dict(data,model=model))['action'],REVIEW)
                    for q in c['questions']:
                        d=scenario(k)
                        d['facts'][q]='Unknown'
                        self.assertEqual(decide(d)['action'],REVIEW)
                    self.assertEqual(decide(dict(data,conflict='Yes'))['action'],REVIEW)

    def test_model_mapping(self):
        for aircraft,expected in [('P100','blade'),('P100 Pro','prop')]:
            result=turn({'text':'Propeller on '+aircraft},lambda _:(json.dumps(
                dict(observation='Propeller',updates=dict(component='prop',model=aircraft))),'mock'))
            self.assertEqual(result['component'],expected)
            self.assertEqual(result['question'],'finding')

    def test_public_photos(self):
        from pathlib import Path
        for f in ('photo-initial.json','photo-results.json'):
            rows=json.loads(Path(__file__).with_name(f).read_text(encoding='utf8'))
            self.assertEqual(len(rows),4)
            for row in rows:
                self.assertFalse(set(row['data']['state'])-{'component'})
