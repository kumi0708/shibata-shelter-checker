import csv,io,json,unittest,zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
GSI=ROOT/'data/gsi'
class TestPrefecture(unittest.TestCase):
    def test_data(self):
        i=json.loads((GSI/'index.json').read_text())
        self.assertEqual(len(i['cities']),30)
        self.assertEqual(i['total'],5044)
        self.assertEqual(sum(x['areas'] for x in i['cities'].values()),2912)
        self.assertEqual(sum(x['shelters'] for x in i['cities'].values()),2132)
        self.assertEqual(i['cities']['15385']['areas'],0)
        files={f:json.loads((GSI/f).read_text()) for f in {x['file'] for x in i['cities'].values()}}
        decoded={}
        for code,c in i['cities'].items():
            rows=files[c['file']][code]
            self.assertEqual(len(rows),c['shelters']+c['areas'])
            for r in rows:
                self.assertEqual(r[0][1:6],code)
                self.assertNotIn((r[0],r[1]),decoded)
                decoded[r[0],r[1]]=r
        self.assertEqual(len(decoded),5044)
        with zipfile.ZipFile(GSI/'source.zip') as z:
            for k,f in [(0,'shelters.csv'),(1,'areas.csv')]:
                rows=list(csv.DictReader(io.StringIO(z.read(f).decode('utf-8-sig'))))
                for r in rows:
                    d=decoded[r['共通ID'],k]
                    self.assertEqual(d[2:4],[r['施設・場所名'],r['住所']])
                    self.assertEqual(d[4:6],[float(r['緯度']),float(r['経度'])])
                    self.assertEqual(d[6],r['備考'])
        self.assertEqual(sum(r[1]==0 and r[0][-2]=='2' for r in decoded.values()),305)
if __name__=='__main__':unittest.main()
