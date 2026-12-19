from _path import ROOT,RESULTS
import unittest
import v4
from test_v3 import PHOTO,fake
from test_providers import example
from providers import recommend

class V4Tests(unittest.TestCase):
    def setUp(self):
        self.answers={name:dict(inventory=['Symmetric rotor outlines'],quality='clear',
                                areas=['propulsion'],signs=[]) for name in v4.TASKS}
        self.answers['Evidence critique']=dict(visible=['blade'],relevant=[],conflict=False,gaps=[])

    def photo(self,log=None):
        return v4.process(dict(image=PHOTO,detail=PHOTO),fake(self.answers,log))

    def test_critique_can_recover_a_shared_miss(self):
        calls={}
        r=self.photo(calls)
        self.assertEqual(len(calls),5)
        self.assertEqual(len(calls['Regional inspection'][-1]['content']),3)
        self.assertEqual(r['agreed'],[])
        self.assertEqual(r['review'],['blade'])
        self.assertEqual(r['recommendation']['lora']['contact'],'L2')
        self.assertIsNone(r['recommendation']['lora']['repair'])

    def test_bad_call_blocks_consensus(self):
        for k in v4.TASKS:
            self.answers[k]['signs']=['blade']
        self.assertEqual(self.photo()['agreed'],['blade'])
        self.answers['Independent inspection']=TimeoutError()
        r=self.photo()
        self.assertFalse(r['agreed'])
        self.assertIn('Independent inspection',r['errors'])

    def test_unknown_code_blocked(self):
        self.answers['Evidence critique']['visible']=['unrecognised']
        self.assertIn('Evidence critique',self.photo()['errors'])

    def test_component_used_as_area(self):
        self.answers['Regional inspection']['areas']=['skid']
        self.answers['Evidence critique']['visible']=[]
        r=self.photo()
        self.assertIn('airframe',r['areas'])
        self.assertEqual(r['review'],[])
        self.assertEqual(r['errors'],[])

    def test_skid_and_battery(self):
        self.answers['Evidence critique']['visible']=['skid']
        self.assertEqual(self.photo()['review'],['skid'])
        self.answers['Evidence critique']['visible']=['swelling']
        r=self.photo()['recommendation']['lora']
        self.assertEqual(r['contact'],'L3')
        self.assertIsNone(r['repair'])

    def test_provisional_levels(self):
        for task,level in [('tube','L1'),('fc','L2')]:
            r=v4.lora(recommend(example(task)))
            self.assertEqual(r['repair'],level)
            self.assertFalse(r['authorised'])
            self.assertEqual(r['removedItem'],'Unresolved')

    def test_text_only(self):
        self.answers['Text extraction']=dict(updates={'component':'arm','model':'P100 Pro'},observation='Arm problem')
        self.answers['Evidence critique']['visible']=[]
        r=v4.process(dict(text='P100 Pro arm'),fake(self.answers))
        self.assertEqual(r['passes'],[])
        self.assertIsNone(r['recommendation']['lora']['repair'])
