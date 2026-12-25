import json,unittest,collections
from convert import load,ROOT
class DataTest(unittest.TestCase):
    def test_snapshot(self):
        a=load('shelter','shelters.csv'); b=load('area','areas.csv')
        data=json.loads((ROOT/'data/sites.json').read_text())
        self.assertEqual(data['sites'],a+b)
        self.assertEqual((len(a),len(b)),(51,59))
        self.assertEqual(len({x['key'] for x in a+b}),110)
        self.assertEqual(collections.Counter(x['region'] for x in a),{'新発田':35,'豊浦':5,'紫雲寺':5,'加治川':6})
        self.assertEqual(sum(x['hazards']['flood'] is True for x in b),43)
        self.assertEqual(sum(x['hazards']['volcano'] is None for x in b),59)
        self.assertEqual(sum(bool(x['notes']) for x in a+b),35)
        self.assertTrue(all('hazards' not in x for x in a))
if __name__=='__main__':unittest.main()
