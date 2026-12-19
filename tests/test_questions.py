from _path import ROOT,RESULTS
import json,unittest
import questions

def reply(question='Which blade is broken?',options=None):
    q=lambda s:dict(en=s,zh='哪一塊？')
    return json.dumps(dict(question=q(question),options=options or [dict(q('A blade is cracked'),finding='propeller'),dict(q('The blades look fine'),finding=None)]))

class QuestionTests(unittest.TestCase):
    def ask(self,raw,log=None,**data):
        def call(history):
            if log is not None: log.append(history)
            return raw,''
        return questions.ask(dict(dict(messages=['it fell']),**data),call)

    def test_case_reaches_the_model_and_answer_maps_to_a_finding(self):
        log=[]
        r=self.ask(reply(),log,notes=['Front blade short'],asked=[dict(q='What happened?',a='Not sure')])
        packet=json.loads(log[0][1]['content'][0]['text'])
        self.assertEqual((packet['messages'],packet['photo_notes']),(['it fell'],['Front blade short']))
        self.assertEqual(packet['earlier'][0]['answer'],'Not sure')
        self.assertEqual([o['finding'] for o in r['options']],['propeller',None])
        self.assertEqual(set(r),{'question','options'})

    def test_invented_finding_rejected(self):
        bad=[dict(en='a',zh='b',finding='weld the arm'),dict(en='c',zh='d',finding=None)]
        with self.assertRaises(ValueError): self.ask(reply(options=bad))

    def test_finding_must_suit_the_model(self):
        cable=[dict(en='A wire is cut',zh='電線斷咗',finding='cable'),dict(en='No',zh='沒有',finding=None)]
        self.assertTrue(self.ask(reply(options=cable),model='P100 Pro'))
        with self.assertRaises(ValueError): self.ask(reply(options=cable),model='P100')

    def test_unsafe_questions_rejected(self):
        for q in ['Can you turn it on and look?','Does it work if you try to fly?','Can you open the battery?','It is safe, right?','Can you touch the blade?']:
            with self.subTest(q=q),self.assertRaises(ValueError): self.ask(reply(q))

    def test_bad_shapes_and_limit(self):
        for raw in ['hello','{}',reply(options=[dict(en='one',zh='一',finding=None)]),reply('x'*161)]:
            with self.subTest(raw=raw[:20]),self.assertRaises((ValueError,KeyError)): self.ask(raw)
        with self.assertRaises(ValueError): self.ask(reply(),asked=[dict(q='a',a='b')]*8)

    def test_spray_symptom_cannot_settle_the_case(self):
        o=[dict(en='No spray came out',zh='沒有噴出',finding='flow'),dict(en='Spray is normal',zh='正常',finding=None)]
        with self.assertRaises(ValueError): self.ask(reply(options=o))

    def test_duplicate_unsure_answers_dropped(self):
        o=[dict(en=e,zh=z,finding=None) for e,z in [('The left side','左邊'),('The right side','右邊'),('I cannot tell','看不出')]]
        self.assertEqual(len(self.ask(reply(options=o))['options']),2)

    def test_one_retry_only(self):
        seen=[]
        def call(history):
            seen.append(1)
            return ('bad' if len(seen)==1 else reply()),''
        self.assertTrue(questions.ask(dict(messages=['x']),call))
        seen.clear()
        with self.assertRaises(ValueError): questions.ask(dict(messages=['x']),lambda h:(seen.append(1) or 'bad',''))
        self.assertEqual(len(seen),2)

    def test_part_without_a_rule_goes_to_inspection(self):
        o=[dict(en='The leg is bent',zh='機腳彎曲',finding='inspect'),dict(en='It is straight',zh='沒有彎曲',finding=None)]
        self.assertEqual(self.ask(reply(options=o))['options'][0]['finding'],'inspect')

    def test_possible_battery_damage_always_leads_to_the_warning(self):
        for en,zh,want in [('A battery or wire is visibly damaged','電池或電線有損壞','battery'),('The battery is swollen','電池脹起','battery'),
                           ('Near the battery','電池附近','battery'),('The battery is not damaged','電池沒有損壞',None)]:
            for given in (None,'cable'):
                o=[dict(en=en,zh=zh,finding=given),dict(en='A blade is bent',zh='槳葉彎曲',finding='propeller')]
                got=self.ask(reply(options=o),model='P100 Pro')['options'][0]['finding']
                self.assertEqual(got,want or given,en)

    def test_bare_battery_answer_counts_when_damage_is_reported(self):
        o=[dict(en='The battery',zh='電池',finding=None),dict(en='The motors',zh='馬達',finding=None)]
        self.assertEqual(self.ask(reply('Where is the smell from?',o),messages=['something smells burnt'])['options'][0]['finding'],'battery')
        self.assertIsNone(self.ask(reply('Where is the light?',o),messages=['see photo'])['options'][0]['finding'])
