from _path import ROOT,RESULTS
import unittest
from unittest.mock import patch
import repairs,v4
from test_v3 import PHOTO,fake
from workflow import SIGNS

class RepairGuideTests(unittest.TestCase):
    def setUp(self):
        self.answers={name:dict(inventory=['Rotor outlines'],quality='clear',areas=['propulsion'],signs=[]) for name in v4.TASKS}
        self.answers['Evidence critique']=dict(visible=['blade'],relevant=[],conflict=False,gaps=[])

    def guide(self,**data):
        return v4.process({**dict(image=PHOTO),**data},fake(self.answers))['guide']

    def rules(self,g):
        return {r['id']:r for r in g['rules']}

    def test_photo_suggests_without_choosing(self):
        g=self.guide()
        self.assertEqual({r['id'] for r in g['rules'] if r['suspected']},{'propeller','clamp'})
        self.assertIsNone(g['model'])
        self.assertFalse(g['authorised'])
        self.assertNotIn('finding',g)

    def test_battery_goes_to_manufacturer(self):
        self.answers['Evidence critique']['visible']=['swelling']
        g=self.guide()
        self.assertTrue(g['battery'])
        self.assertEqual(self.rules(g)['battery']['level'],'L3')
        self.assertNotIn('dispos',str(self.rules(g)['battery']).lower())

    def test_low_flow_is_not_a_replacement(self):
        r=self.rules(self.guide())
        self.assertEqual(r['flow']['level'],'care')
        self.assertEqual(r['tube']['level'],'L1')
        self.assertIn('not enough reason',r['flow']['do'][0])

    def test_controller_needs_workshop_software(self):
        r=self.rules(self.guide())['controller']
        self.assertEqual(r['level'],'L2')
        self.assertIn('software',r['do'][0])

    def test_every_rule_is_complete(self):
        ids=[r['id'] for r in repairs.GUIDE['rules']]
        self.assertEqual(len(ids),len(set(ids)))
        for r in repairs.GUIDE['rules']:
            with self.subTest(rule=r['id']):
                self.assertIn(r['level'],('care','L1','L2','L3'))
                self.assertTrue(set(r['signs'])<=set(SIGNS))
                self.assertTrue(r['sources'] and set(r['sources'])<={'P100','P100 Pro'})
                self.assertTrue(all(len(r[k])==2 and all(r[k]) for k in ('finding','do')))

    def test_changed_manual_removes_rules(self):
        with patch('workflow.intact',return_value=False):
            g=self.guide()
        self.assertEqual((g['rules'],g['direct']),([],{}))

    def test_follow_up_keeps_photo_signs(self):
        self.answers['Text extraction']=dict(updates={'model':'P100 Pro'},observation='Model given')
        self.answers['Evidence critique']['visible']=[]
        g=self.guide(image='',text='It is a P100 Pro',priorSigns=['frame'])
        self.assertEqual(g['model'],'P100 Pro')
        self.assertTrue(self.rules(g)['arm']['suspected'])

class PlainWordsTests(unittest.TestCase):
    """Farmers' own words must work even when every model call fails."""
    down={name:TimeoutError() for name in [*v4.TASKS,'Text extraction','Evidence critique']}

    def ask(self,text,**data):
        return v4.process(dict(data,text=text),fake(self.down))

    def test_everyday_words(self):
        for text,expected in [('the spinny thing is snapped',['propeller']),('a wing broke',['propeller']),
                ('the leg is bent',['legs']),('water not coming out',['flow']),('wire is hanging out',['cable']),
                ('隻翼斷咗',['propeller']),('條喉穿咗',['tube']),('噴頭塞住咗',['nozzle','flow']),
                ('this is broken',[]),('what is happening',[]),('it fell down',[]),('架機跌咗落嚟',[])]:
            with self.subTest(text=text):
                g=self.ask(text)['guide']
                self.assertEqual(g['hints'],expected)
                self.assertTrue(g['rules'])
                self.assertFalse(g['battery'])

    def test_everyday_battery_danger(self):
        for text in ['the battery is fat','battery puffed up','battery is smoking','電池脹咗','電池好燙']:
            with self.subTest(text=text):
                r=self.ask(text)
                self.assertTrue(r['guide']['battery'])
                self.assertEqual(r['recommendation']['route'],'support')

    def test_later_message_keeps_the_hint(self):
        g=self.ask('It is a P100 Pro',priorHints=['propeller','invented'])['guide']
        self.assertEqual((g['model'],g['hints']),('P100 Pro',['propeller']))
        self.assertTrue(next(r for r in g['rules'] if r['id']=='propeller')['suspected'])
