from _path import ROOT,RESULTS
import unittest, json
from engine import *
from triage import suggest


def scenario(case='tube'):
    c=KB['cases'][case]
    site=dict.fromkeys(GATES,'Yes')
    site.update(software='Yes',travel=0,queue=0,supply=1,work=1)
    return dict(case=case,model=c['models'][-1],facts=dict.fromkeys(c['questions'],'Yes'),
                conflict='No',confirmed=True,sites=dict(Field=dict(site,provider='A'),
                Workshop=dict(site,provider='B',travel=2,queue=1,supply=0)))

class Checks(unittest.TestCase):
    def test_time(self):
        d=scenario()
        for delay,expected in [(1,'Field'),(3,'Equal'),(5,'Workshop'),('', 'Workshop is the only')]:
            d['sites']['Field']['supply']=delay
            self.assertTrue(decide(d)['ranking'].startswith(expected))
        d['sites']['Workshop']['supply']=2
        self.assertEqual(decide(d)['sites']['Workshop']['hours'],4)
        d['sites']['Workshop']['work']=''
        self.assertIn('unranked',decide(d)['ranking'])

    def test_states(self):
        s=scenario()['sites']['Field']
        for change,status in [({},WAIT),({'permission':'Unknown'},REVIEW),({'permission':'No','skills':'Unknown'},BLOCK),
            ({'supply':0},READY),({'supply':''},UNKNOWN),({'supply':-2},UNKNOWN),({'work':'NaN'},UNKNOWN),
            ({'skills':'N/A'},REVIEW),({'supervision':'N/A'},REVIEW),({'supervision':'N/A','basis':'test'},WAIT)]:
            self.assertEqual(screen(dict(s,**change),'tube')['status'],status)

    def test_missing(self):
        for key in ['tube','fc']:
            for field in KB['cases'][key]['questions']:
                for v in ['No','Unknown']:
                    d=scenario(key)
                    d['facts'][field]=v
                    self.assertFalse(decide(d)['sites'])
        for change in [{'model':'Unknown'},{'confirmed':False},{'conflict':'Yes'}]:
            self.assertFalse(decide(dict(scenario(),**change))['sites'])

    def test_software(self):
        d=scenario('fc')
        d['sites']['Field']['software']='No'
        result=decide(d)['sites']
        self.assertEqual(result['Field']['status'],BLOCK)
        self.assertEqual(result['Workshop']['hours'],4)

    def test_battery(self):
        d=scenario('battery')
        d.update(conflict='Yes',confirmed=False)
        self.assertIn('Stop using',decide(d)['action'])
        self.assertFalse(decide(d)['sites'])
        d['facts']['damage']='Unknown'
        self.assertEqual(decide(d)['action'],REVIEW)

    def test_observation(self):
        valid=dict(component='tube',observation='Low flow',uncertainty='Cause unknown')
        for change in [dict(action='Repair'),dict(component='motor'),dict(observation='')]:
            with self.assertRaises(ValueError):
                suggest(dict(text='sample'),lambda _: (json.dumps(dict(valid,**change)),'mock'))
        self.assertEqual(suggest(dict(text='sample'),lambda _: (json.dumps(valid),'mock'))['component'],'tube')
        with self.assertRaises(TimeoutError):
            suggest(dict(text='sample'),lambda _: (_ for _ in ()).throw(TimeoutError()))

if __name__=='__main__':
    unittest.main()
