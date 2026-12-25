# 新潟県 避難所チェッカー（新発田市デフォルト）
[English README](README.en.md) ｜ [Webアプリを開く](https://kumi0708.github.io/shibata-shelter-checker/)

新潟県新発田市のオープンデータから、**指定避難所51件・避難場所59件（市CSV計110行）**を調べる、平常時のための静的Webアプリです。同じ施設の建物とグラウンドが別の避難先として掲載されることがあります。公式機関のサービスではありません。

> **重要：リアルタイムの開設状況、安全性、空き人数、避難経路は分かりません。** 災害時は[新発田市の防災・緊急情報](https://www.city.shibata.lg.jp/1008718/index.html)を優先してください。

## 新潟県全域へ拡張（2026-12-25）

![県内全30市町村の構成](docs/prefecture.svg)

- 初期表示はこれまでの新発田市公式オープンデータ110行（2024年8月1日時点）。
- 市町村選択で新潟県の全30市町村、または県全域を選択。県全域は国土地理院の公開データ5,044行（指定避難所2,132行、指定緊急避難場所2,912行）。新発田市では国土地理院版（避難所62、避難場所59）へ切り替え可能。
- 国土地理院データの阿賀町は指定避難所3行のみ公開。指定緊急避難場所が存在しないという意味ではないため、町の公式ハザードマップへ誘導。
- 市データと県データを混ぜて二重計上しない。県データの災害欄の空欄は非該当（国土地理院の定義）。福祉避難所305行を共通IDの種別コードで区別し、受入条件を表示。国土地理院版には収容人数・電話番号がないため表示上は未記載。
- 市町村単位で分割された6個のJSONを必要時に読込み、県全域はマーカークラスタリングと施設リストの120件単位表示で軽量化。
- [新潟県全域を表示](https://kumi0708.github.io/shibata-shelter-checker/?area=all) ｜ [レスポンシブテスト](https://kumi0708.github.io/shibata-shelter-checker/tools/responsive-test.html)

## できること

- 避難所（生活を一時的に確保する施設）と避難場所（危険から逃れる場所）を別の色・記号で表示。
- 新発田／豊浦／紫雲寺／加治川、施設名・住所、災害種別で検索。
- 地図または施設リストから住所、電話番号、想定収容人数、特記事項、指定災害種別を確認。
- 端末の現在地を許可して取得し、近い順に並べる。距離は直線距離のみ。
- 地理院地図、市のハザードマップ・防災情報にアクセス。スマートフォン／PC対応。

## データ処理

![データ処理の全体像](docs/data-flow.svg)

- CP932の公式CSV 2本をPythonで読み、UTF-8 JSONに変換。IDが重複する行を消さず、種別＋原CSV行番号で一意なキーを作成。
- JSが検索条件を組み合わせて絞り込み、同じ結果をLeaflet地図と施設一覧に反映。
- 位置情報はボタンを押した時だけ取得し、端末上のハーサイン距離計算に使用。保存や独自サーバー送信なし。地図の表示範囲に応じて地理院タイルは取得されます。

![災害別の絞り込み](docs/hazard-filter.svg)

「洪水」などを指定すると、その災害種別の欄が1である**避難場所**だけになります。市CSVの空欄は未記載、国土地理院CSVの空欄は非該当。避難所CSVに災害種別情報はないため、対象災害で利用可能かどうかを推定しません。想定収容人数を現在の空き人数と扱わず、地図への位置は原CSVの緯度経度そのままです。

## データ出典・時点

国土地理院の[指定緊急避難場所・指定避難所データ](https://hinanmap.gsi.go.jp/hinanjocp/hinanbasho/koukaidate.html)の新潟県版（DB最終更新2026年12月22日、取得2026年12月25日）を加工して作成。[国土地理院コンテンツ利用規約](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html)に従い、県版の出典を明記。市町村別DB更新日は指定日と異なり未掲載・更新遅れがあり得ます。災害時は[新潟県防災ポータル](https://www.bousai.pref.niigata.jp/)・各自治体の最新情報を必ず確認してください。原CSVは data/gsi/source.zip に同梱。福祉避難所は[共通IDの仕様](https://hinanmap.gsi.go.jp/hinanjocp/hinanbasho/pdf/kyotsu_ID.pdf)に基づいて区別。

- [新発田市オープンデータ](https://www.city.shibata.lg.jp/machidukuri/opendata/1024525.html) 「避難所」「避難場所」2024年8月1日時点、2026年12月25日取得。[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) に基づき加工。原CSVは data/ に同梱。
- [市の避難場所・避難所案内](https://www.city.shibata.lg.jp/kurashi/iza/sonae/1010455/1007159.html)、[市ハザードマップ](https://www.city.shibata.lg.jp/kurashi/iza/sonae/1008873/1008875.html)。
- 背景：[地理院タイル（淡色地図）](https://maps.gsi.go.jp/development/ichiran.html)。Leaflet（BSD-2-Clause、vendor/LICENSE-Leaflet.txt）、Leaflet.markercluster（MIT、vendor/markercluster/LICENSE.txt）。地図タイルは再配布せず必要時に取得。
- UI：Evangelion-inspired console design（[anime-design-skills](https://github.com/TakuroFukamizu/anime-design-skills) の実用端末の設計原則を参考）。公式ロゴ・画像・フォントは使用していません。

## ローカル起動・再現

Python 3で `python tools/convert.py` を実行するとJSONを再生成できます（data/の原CSVを使用）。

```sh
python tools/test_data.py
python tools/convert_prefecture.py
python tools/test_prefecture.py
python -m http.server 8381
```

ブラウザで http://localhost:8381/ を開いてください。UIのテストスクリプトは tools/test_ui.py（Python Playwright / Chromium）に収録。位置情報はHTTPSまたはlocalhostで、ユーザーの許可が必要です。データの更新時には変換・件数テストと公式の最新案内との照合を行ってください。
