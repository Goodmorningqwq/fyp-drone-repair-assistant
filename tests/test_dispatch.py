import json,unittest
from _path import ROOT,RESULTS
from dispatch import INDEX,PEOPLE,choose,job,screen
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
