"""Transform GSI Niigata public CSVs to compact, city-addressed JSON batches."""
import csv,json,collections,zipfile,io
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
GSI=ROOT/'data/gsi'
HAZARDS=['洪水','崖崩れ、土石流及び地滑り','高潮','地震','津波','大規模な火事','内水氾濫','火山現象']
def build():
    with zipfile.ZipFile(GSI/'source.zip') as z:
        def rows(name):
            return list(csv.reader(io.StringIO(z.read(name).decode('utf-8-sig')))) if name=='municipalities.csv' else list(csv.DictReader(io.StringIO(z.read(name).decode('utf-8-sig'))))
        cities={x[0]:{'name':x[1].removeprefix('新潟県'),'gsiUpdated':x[3],'status':x[5] if len(x)>5 else ''} for x in rows('municipalities.csv')}
        assert len(cities)==30
        by=collections.defaultdict(list)
        seen=set()
        for kind,filename in [(0,'shelters.csv'),(1,'areas.csv')]:
            for r in rows(filename):
                uid=r['共通ID'];city=uid[1:6]
                assert city in cities and (kind,uid) not in seen
                seen.add((kind,uid))
                lat,lon=float(r['緯度']),float(r['経度'])
                assert 36.5<lat<38.7 and 137.3<lon<140.5
                # id, type(0 shelter,1 site), name, address, lat, lon, notes,
                # hazard mask (1 means designated; blank not inferred), overlap, eligibility, additional
                mask=sum(1<<i for i,k in enumerate(HAZARDS) if r.get(k)=='1')
                by[city].append([uid,kind,r['施設・場所名'],r['住所'],lat,lon,r['備考'],mask,
                    int(r.get('指定避難所との住所同一',r.get('指定緊急避難場所との住所同一',''))=='1'),
                    r.get('受入対象者',''),r.get('その他市町村長が必要と認める事項','')])
        assert set(by)==set(cities)
        groups=[];current={};size=0
        for code,rs in sorted(by.items()):
            # Batches <= ~160 KiB except for any single large city.
            n=len(json.dumps(rs,ensure_ascii=False,separators=(',',':')).encode())
            if current and size+n>130000:
                groups.append(current);current={};size=0
            current[code]=rs;size+=n
        if current:groups.append(current)
        for p in GSI.glob('batch-*.json'):p.unlink()
        for i,g in enumerate(groups):
            file=f'batch-{i}.json'
            for code,rs in g.items():
                cities[code].update({'file':file,'shelters':sum(r[1]==0 for r in rs),'areas':sum(r[1]==1 for r in rs)})
            (GSI/file).write_text(json.dumps(g,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
        total=sum(map(len,by.values()))
        assert total==5044 and sum(c['shelters'] for c in cities.values())==2132 and sum(c['areas'] for c in cities.values())==2912
        assert cities['15385']['areas']==0 and cities['15206']['shelters']==62 and cities['15206']['areas']==59
        (GSI/'index.json').write_text(json.dumps({'retrieved':'2026-12-25','prefectureUpdated':'2026-12-22','cities':cities,'total':total},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
        print(len(groups),'batches',total,'records')
        print([(k,v['name'],v['shelters'],v['areas']) for k,v in cities.items()])
if __name__=='__main__': build()
