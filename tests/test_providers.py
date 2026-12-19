from _path import ROOT,RESULTS
import unittest
from engine import KB
from providers import recommend


def example(key='tube'):
    case=KB['cases'][key]
    state={q:'Yes' for q in case['questions'] if q!='scope'}
    state['model']=case['models'][0]
    return dict(component=key,state=state,agreed=[],review=[],warning='',quality=True,
                sources=[dict(rule=case['rule'])],errors=[],
                critique=dict(conflict=False,relevant=[case['rule']]))


class ProviderTests(unittest.TestCase):
    def test_fictional_times(self):
        result=recommend(example())
        self.assertEqual(result['route'],'field')
        self.assertEqual(result['hours'],2)
        self.assertEqual(result['comparison']['workshop']['hours'],4)
        self.assertFalse(result['authorised'])

    def test_controller_needs_software(self):
        result=recommend(example('fc'))
        self.assertEqual(result['route'],'workshop')
        self.assertIsNone(result['comparison']['field']['hours'])

    def test_no_ranking(self):
        for change in [dict(errors=['Evidence critique']),dict(quality=False),
                       dict(sources=[]),dict(review=['frame']),dict(agreed=['wires']),
                       dict(critique=dict(conflict=True)),dict(state=dict(model='P100 Pro')),
                       dict(critique=dict(conflict=False,relevant=[]))]:
            with self.subTest(change=change):
                result=recommend({**example(),**change})
                self.assertEqual(result['comparison'],{})
                self.assertFalse(result['authorised'])

    def test_battery_overrides(self):
        self.assertEqual(recommend(example(),hazard=True)['reason'],'battery')
        self.assertEqual(recommend(example(),['leak'])['route'],'support')

    def test_prior_signs(self):
        self.assertEqual(recommend(example(),['frame'])['route'],'specialist')
        self.assertEqual(recommend(example(),['spray'])['comparison'],{})
