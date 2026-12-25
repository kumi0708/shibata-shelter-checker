"""Convert the two official 2024-08-01 Shibata CSV snapshots without guessing."""
import csv,json,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
HAZARDS={'flood':'洪水','landslide':'崖崩れ、土石流及び地滑り','surge':'高潮','quake':'地震','tsunami':'津波','fire':'大規模な火事','inland':'内水氾濫','volcano':'火山現象'}
def load(kind,filename):
    rows=[]
    with (ROOT/'data'/filename).open(encoding='cp932',newline='') as f:
        for r in csv.DictReader(f):
            r={k:(v or '').strip() for k,v in r.items()}
            capacity=r['想定収容人数'].replace(',','')
            assert r['市区町村名']=='新発田市'
            lat,lon=float(r['緯度']),float(r['経度'])
            assert 37.7<lat<38.2 and 139.1<lon<139.7
            item=dict(key=f"{kind}-{r['№']}",sourceId=r['ID'],kind=kind,region=r['地域'],name=r['名称'],subname=r.get('名称_2',''),address=r['所在地'],lat=lat,lon=lon,phone=r['電話番号'],capacity=int(capacity) if capacity.isdigit() else None,notes=r['特記事項'])
            if kind=='area':
                item['hazards']={k:r['災害種別_'+v]=='1' if r['災害種別_'+v] in ('0','1') else None for k,v in HAZARDS.items()}
                item['overlap']=r['指定避難所との重複']=='1'
            rows.append(item)
    assert len({r['key'] for r in rows})==len(rows)
    return rows
if __name__=='__main__':
    rows=load('shelter','shelters.csv')+load('area','areas.csv')
    assert len(rows)==110
    (ROOT/'data'/'sites.json').write_text(json.dumps({'asOf':'2024-08-01','retrieved':'2026-12-25','sites':rows},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
