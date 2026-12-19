from _path import ROOT,RESULTS
import json,unittest
import subject,v4
from unittest.mock import patch
PHOTO='data:image/jpeg;base64,/9j/'

class SubjectTests(unittest.TestCase):
    def go(self,reply,**data):
        names=[]
        def run(name,job):
            names.append(name)
            if name=='Photo subject':
                return job(lambda h:(reply,''))
            raise RuntimeError('offline')
        return v4.process(dict(dict(image=PHOTO),**data),run),names

    def test_plane_stops_before_any_damage_check(self):
        for kind in ('aircraft','other'):
            r,names=self.go(json.dumps(dict(kind=kind,seen='White aeroplane in a field')),text='oh no')
            self.assertEqual(names,['Photo subject'])
            self.assertTrue(r['subject']['stop'])
            self.assertNotIn('recommendation',r)

    def test_drone_or_unclear_continues(self):
        for reply in ('{"kind":"farm_drone","seen":"drone"}','{"kind":"unclear","seen":""}','nonsense','{"kind":"boat","seen":""}'):
            r,names=self.go(reply)
            self.assertIn('Whole image',names)
            self.assertFalse(r['subject']['stop'])

    def test_farmer_can_override(self):
        r,names=self.go('{"kind":"aircraft","seen":""}',confirmed=True)
        self.assertNotIn('Photo subject',names)
        self.assertIn('recommendation',r)

    def test_battery_report_is_never_stopped(self):
        for text in ('my battery is swollen','電池脹起'):
            r,_=self.go('{"kind":"other","seen":"grass"}',text=text)
            self.assertEqual(r['recommendation']['reason'],'battery')

    def test_text_only_has_no_photo_check(self):
        with patch.object(subject,'look',side_effect=AssertionError):
            _,names=self.go('',image='',text='it fell')
        self.assertNotIn('Photo subject',names)

    def test_bad_photo_rejected_before_sending(self):
        with self.assertRaises(Exception): self.go('{}',image='data:image/png;base64,AAAA')
