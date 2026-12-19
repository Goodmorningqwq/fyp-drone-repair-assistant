from _path import ROOT,RESULTS
import unittest, json
from unittest.mock import patch
from workflow import process,lookup,clean,KB,SYSTEMS
from execution import assess
from test_engine import scenario

PHOTO='data:image/jpeg;base64,/9j/'
def fake(answers,log=None):
    def invoke(name,job):
        def call(messages):
            if log is not None:
                log[name]=messages
            answer=answers[name]
            if isinstance(answer,Exception):
                raise answer
            return json.dumps(answer),'mock'
        return job(call)
    return invoke

class V3Tests(unittest.TestCase):
    def setUp(self):
        self.responses={'Text extraction':dict(observation='Reported arm damage.',updates=dict(component='arm',model='P100 Pro')),
         'Whole image':dict(areas=['airframe'],quality='clear',signs=['frame']),
         'Edges and wiring':dict(areas=['airframe'],quality='clear',signs=['frame','wires']),
         'Evidence critique':dict(relevant=['ARM-01'],visible=['frame'],gaps=[],conflict=False)}

    def test_blind_and_mixed(self):
        log={}
        r=process(dict(text='My P100 Pro arm looks wrong',image=PHOTO),fake(self.responses,log))
        self.assertEqual(len(log),4)
        for k in ['Whole image','Edges and wiring']:
            self.assertNotIn('My P100 Pro',str(log[k]))
        self.assertIn('ARM-01',str(log['Evidence critique']))
        self.assertEqual(r['agreed'],['frame'])
        self.assertEqual(r['review'],['wires'])
        self.assertEqual(r['status'],'Review required')
        self.assertNotIn('finding',r['state'])

    def test_wrong_source(self):
        self.responses['Evidence critique']['relevant']=['BAT-01']
        r=process(dict(text='P100 Pro arm',image=PHOTO),fake(self.responses))
        self.assertEqual(r['errors'],['Evidence critique'])
        self.assertFalse(r['agreed'])

    def test_no_clearance_on_failure(self):
        for bad in [TimeoutError(),dict(areas=[],quality='limited',signs=['frame']),dict(areas=[],quality='unusable',signs=['frame'])]:
            self.responses['Whole image']=bad
            r=process(dict(text='P100 Pro arm',image=PHOTO),fake(self.responses))
            self.assertFalse(r['agreed'])
            self.assertEqual(r['status'],'Review required')
            self.assertIn('frame',r['review'])

    def test_correction(self):
        self.responses['Text extraction']['updates']={'model':'P100'}
        r=process(dict(state=dict(component='arm',model='P100 Pro',finding='Yes'),text='Actually P100'),fake(self.responses))
        self.assertNotIn('finding',r['state'])
        self.assertEqual(r['component'],'unknown')
        self.assertFalse(r['sources'])

    def test_five_systems(self):
        self.assertEqual(len(SYSTEMS),5)
        for area in SYSTEMS:
            self.responses['Whole image']['areas']=[area]
            r=process(dict(image=PHOTO),fake(self.responses))
            self.assertIn(area,r['areas'])
            self.assertEqual(r['component'],'unknown')

    def test_scope(self):
        self.assertEqual(lookup('Other',{'arm'}),[])
        self.assertEqual(lookup('T40',{'arm'})[0]['rule'],'T40-CHECK')
        self.assertTrue(all(c['doc']=='t50' for c in lookup('T50',{'fc'})))
        with patch('workflow.intact',return_value=False):
            self.assertFalse(lookup('P100 Pro',{'arm'}))

    def test_critical_warning(self):
        r=process(dict(text='My P100 battery is swollen'),fake({}))
        self.assertIn('stop using',r['warning'].lower())
        self.assertEqual(r['status'],'Review required')

    def test_wrapper(self):
        d=dict(scenario(),reviewProfile='standard',reviewEvidence='CCAR-92 92.619(c)(1) review record',
               verification=dict(rule='TUB-01',revision=KB['version'],verified=True,record='TST-2026'))
        self.assertTrue(assess(d)['sites'])
        self.assertFalse(assess(dict(d,handoffReview=True))['sites'])
        with patch('execution.intact',return_value=False):
            self.assertFalse(assess(d)['sites'])
        for change in [dict(rule='BAT-01'),dict(verified=False),dict(revision='old'),dict(record='?')]:
            self.assertFalse(assess(dict(d,verification=dict(d['verification'],**change)))['sites'])

    def test_no_model_authority(self):
        for key in ['permission','scope','organisation','confirmed','reviewProfile','allocation']:
            with self.assertRaises(ValueError):
                clean({key:'Yes'})
