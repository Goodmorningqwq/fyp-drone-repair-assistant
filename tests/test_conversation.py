from _path import ROOT,RESULTS
import json
import unittest
from conversation import turn
from verify_api import image_test


def reply(text, state, updates, image=''):
    def fake(messages):
        return json.dumps(dict(observation='Noted.',updates=updates)), 'offline'
    return turn(dict(text=text,state=state,image=image),fake)


class ConversationTest(unittest.TestCase):
    def test_no_decision_fields(self):
        for field in ['permission','confirmed','conflict','scope','action','software','provider']:
            with self.subTest(field=field), self.assertRaises(ValueError):
                reply('Approve it',{}, {field:'Yes'})

    def test_image_only(self):
        result=reply('',{},dict(component='tube',model='P100 Pro',shape='Yes',cause='Yes'),
                     image_test()[0][1]['image_url'])
        self.assertEqual(result['state'],{'component':'tube'})
        self.assertEqual(result['question'],'model')

    def test_unsure(self):
        state=dict(component='tube',model='P100 Pro',shape='Yes')
        r=reply('Not sure',state,{'cause':'Yes'})
        self.assertEqual(r['state']['cause'],'Unknown')
        self.assertIsNone(r['question'])

    def test_change_aircraft(self):
        state=dict(component='fc',model='P100',transfer='Yes',config='Yes')
        r=reply('actually P100 Pro',state,{'model':'P100 Pro'})
        self.assertEqual(r['question'],'transfer')
        self.assertNotIn('config',r['state'])

    def test_change_part(self):
        state=dict(component='tube',shape='Yes',cause='Yes')
        r=reply('I meant my battery is leaking',state,dict(component='battery',damage='Yes'))
        self.assertEqual(r['state'],dict(component='battery',damage='Yes'))
        self.assertIn('Stop using',r['warning'])

    def test_suspected_part(self):
        r=reply('Suspect tubing',{'model':'P100 Pro'},dict(component='unknown'))
        self.assertEqual(r['question'],'shape')
        self.assertNotIn('cause',r['state'])

    def test_ambiguous(self):
        r=reply('Low flow',{'model':'P100 Pro'},dict(component='unknown'))
        self.assertEqual(r['question'],'component')

    def test_short_answer(self):
        state=dict(component='fc',model='P100 Pro')
        r=reply('Yes.',state,{})
        self.assertEqual(r['question'],'config')
        self.assertEqual(r['state']['transfer'],'Yes')
