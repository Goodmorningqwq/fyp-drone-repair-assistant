from _path import ROOT,RESULTS
import unittest,json
from test_engine import scenario
from execution import assess,KB
from photo_check import compare

class PolicyTest(unittest.TestCase):
    def verified(self,case):
        return dict(verified=True,record='TEST-123',revision=KB['version'],rule=KB['cases'][case]['rule'])
    def test_no_basis(self):
        d=scenario()
        self.assertFalse(assess(d)['sites'])
        self.assertFalse(assess(dict(d,reviewProfile='standard'))['sites'])
        self.assertFalse(assess(dict(d,reviewProfile='external',reviewEvidence='example'))['sites'])
        d.update(reviewProfile='external',verification=self.verified('tube'))
        self.assertFalse(assess(dict(d,reviewEvidence='?'))['sites'])
        self.assertTrue(assess(dict(d,reviewEvidence='Test operator record 2026 section 3'))['sites'])
    def test_complex(self):
        d=dict(scenario('fc'),reviewProfile='complex',reviewEvidence='CCAR-92 article 92.619(c)(4)',verification=self.verified('fc'))
        d['sites']['Field']['organisation']='No'
        d['sites']['Workshop']['organisation']='Yes'
        r=assess(d)
        self.assertIsNone(r['sites']['Field']['hours'])
        self.assertIsNotNone(r['sites']['Workshop']['hours'])
        self.assertEqual(r['policy']['clause'],'92.619(c)(4)')
        d['sites']['Workshop']['organisation']='Unknown'
        self.assertIsNone(assess(d)['sites']['Workshop']['hours'])
    def test_warning(self):
        self.assertIn('Stop using',assess(scenario('battery'))['action'])
    def test_blind(self):
        def fake(messages):
            self.assertEqual(len(messages),2)
            return json.dumps({'signs':['frame'] if 'scene' in messages[1]['content'][0]['text'] else ['frame','wires']}),'mock'
        result=compare('data:image/jpeg;base64,/9j/',fake)
        self.assertEqual(result['agreed'],['frame'])
        self.assertEqual(result['review'],['wires'])
    def test_failure(self):
        def fail(messages):
            raise TimeoutError()
        self.assertEqual(compare('data:image/jpeg;base64,/9j/',fail)['completed'],0)
