import json,unittest
from _path import ROOT,RESULTS
from dispatch import INDEX,PEOPLE,choose,job,screen,screened
from repairs import GUIDE

def reply(choice,*reasons):
    return lambda _:(json.dumps(dict(choice=choice,reasons=list(reasons))),'mock')
def case(finding='propeller',model='P100 Pro',**more):
    return dict(finding=finding,model=model,**more)

class DispatchTests(unittest.TestCase):
    def test_index_is_labelled_fictional_and_complete(self):
        self.assertIn('Fictional',INDEX['basis'])
        self.assertEqual(len(PEOPLE),len(INDEX['people']))
        for r in GUIDE['rules']:
            for model in r['sources']:
                if r['level'] in ('L1','L2'):
                    with self.subTest(finding=r['id'],model=model):
                        self.assertIn(None,screen(r['id'],model).values())

    def test_battery_and_own_care_need_nobody(self):
        for f in ('battery','nozzle','flow',None,'made-up'):
            self.assertIsNone(choose(case(f),lambda _:self.fail('called'))['chosen'])
        self.assertIsNone(job('battery','T40'))
        self.assertIsNone(choose(case(model='other'),lambda _:self.fail('called'))['chosen'])

    def test_unqualified_people_are_removed_first(self):
        c=screen('propeller','P100 Pro')
        self.assertEqual((c['T05'],c['T06'],c['T07'],c['T02'],c['T01']),('authorised','current','model','skill',None))

    def test_model_cannot_pick_someone_unqualified(self):
        # T05 and T06 could start sooner, but neither passes the rules.
        for bad in ('T05','T06','T99',None):
            r=choose(case(),reply(bad,'skill'))
            self.assertEqual((r['by'],r['chosen']),('rule','T01'))

    def test_reasons_must_be_true(self):
        self.assertEqual(choose(case(),reply('T03','soonest'))['by'],'rule')
        self.assertEqual(choose(case(),reply('T01','experience'))['by'],'rule')
        self.assertEqual(choose(case(),reply('T01','severe'))['by'],'rule')
        r=choose(case(),reply('T03','experience','part'))
        self.assertEqual((r['by'],r['chosen'],r['place']),('ai','T03','farm'))

    def test_farmer_sees_three_reasons_at_most(self):
        r=choose(case(review=['blade','skid']),reply('B01','skill','part','several','severe'))
        self.assertEqual((r['by'],r['reasons']),('ai',['severe','several','part']))
        self.assertEqual(choose(case(),reply('T01'))['by'],'rule')

    def test_big_jobs_only_go_to_base(self):
        for f in ('arm','motor','body','pump','cable','controller'):
            r=choose(case(f),reply('T03','skill'))
            self.assertEqual(r['place'],'base',f)

    def test_model_may_send_a_small_job_to_base(self):
        r=choose(case(),reply('B01','severe'))
        self.assertEqual((r['by'],r['place'],r['reasons']),('ai','base',['severe']))

    def test_confirmed_wide_damage_blocks_a_visit(self):
        r=choose(case(agreed=['blade','frame']),reply('T01','part'))
        self.assertEqual((r['by'],r['place']),('rule','base'))
        self.assertEqual(r['checked']['T01'],'base')

    def test_controller_needs_the_software(self):
        c=screen('controller','P100')
        self.assertEqual([i for i,w in c.items() if w is None],['B02','B03'])

    def test_complex_work_needs_an_approved_workshop(self):
        # B04 is skilled, has the part and is free first, but that workshop has no CCAR-145 approval.
        c=screen('arm','P100 Pro')
        self.assertEqual((c['B04'],c['T01'],c['B01']),('approval','base',None))
        self.assertEqual(choose(case('arm'),reply('B04','skill','part'))['chosen'],'B01')
        for task,need in INDEX['work'].items():
            if need['complex']:
                for i,why in screen(task,'P100').items():
                    if why is None: self.assertTrue(INDEX['employers'][PEOPLE[i]['employer']]['ccar145'],(task,i))

    def test_aircraft_licence_alone_is_not_enough(self):
        self.assertEqual(screen('propeller','P100 Pro')['T08'],'licence')
        self.assertTrue(all(w for i,w in screen('arm','P100').items() if i=='T08'))

    def test_antenna_needs_control_link_training(self):
        c=screen('antenna','P100')
        self.assertEqual(c['T02'],'link')
        self.assertTrue(all(PEOPLE[i]['link'] for i,w in c.items() if w is None))

    def test_certificates_match_the_rules_used(self):
        for p in INDEX['people']:
            text=' '.join(c[0] for c in p['certs'])
            for word in ('CCAR-66','HKAR-66'): self.assertEqual(word in text,word in p['licences'],p['id'])
            self.assertEqual('Control-link' in text,p['link'])
            self.assertEqual('XAG type training: P100' in text or 'expired' in text,'P100' in p['models'] and p['authorised'],p['id'])
            self.assertEqual('DJI type training' in text,'T40' in p['models'],p['id'])

    def test_comparisons_are_always_true(self):
        def say(others): return lambda _:(json.dumps(dict(choice='T01',reasons=['part'],others=others)),'mock')
        r=choose(case(),say({'T03':'slower','B01':'newer','T05':'slower'}))
        self.assertEqual((r['by'],r['compared']['T03'],r['compared']['B01']),('ai','slower','travel'))
        self.assertNotIn('T05',r['compared'])
        self.assertEqual(choose(case(),say('bad'))['by'],'ai')

    def test_rule_result_matches_the_final_answer(self):
        for f in ('propeller','arm','antenna'):
            a,b=screened(case(f)),choose(case(f),reply('none'))
            self.assertEqual((a['checked'],a['complex'],a['link']),(b['checked'],b['complex'],b['link']))
        self.assertIsNone(screened(case('battery'))['task'])


    def test_dji_gets_dji_trained_inspection(self):
        self.assertEqual(job('arm','T40'),'inspection')
        r=choose(case('arm','T40'),reply('T04','skill'))
        self.assertIn('T40',PEOPLE[r['chosen']]['models'])

    def test_service_failure_still_gives_someone(self):
        def down(_): raise OSError('down')
        self.assertEqual(choose(case(),down)['chosen'],'T01')
        self.assertEqual(choose(case(review=['blade','skid']),down)['place'],'base')

    def test_every_job_has_someone_for_the_p100(self):
        for task in INDEX['work']:
            able=[i for i,w in screen(task,'P100').items() if w is None]
            self.assertTrue(able,task)
