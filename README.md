# 新発田 避難所チェッカー
[English README](README.en.md) ｜ [Webアプリを開く](https://kumi0708.github.io/shibata-shelter-checker/)

新潟県新発田市のオープンデータから、**指定避難所51件・避難場所59件（市CSV計110行）**を調べる、平常時のための静的Webアプリです。同じ施設の建物とグラウンドが別の避難先として掲載されることがあります。公式機関のサービスではありません。

> **重要：リアルタイムの開設状況、安全性、空き人数、避難経路は分かりません。** 災害時は[新発田市の防災・緊急情報](https://www.city.shibata.lg.jp/1008718/index.html)を優先してください。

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

「洪水」などを指定すると、その災害種別の欄が1である**避難場所**だけになります。空欄は未記載。避難所CSVに災害種別情報はないため、対象災害で利用可能かどうかを推定しません。想定収容人数を現在の空き人数と扱わず、地図への位置は原CSVの緯度経度そのままです。

## データ出典・時点

- [新発田市オープンデータ](https://www.city.shibata.lg.jp/machidukuri/opendata/1024525.html) 「避難所」「避難場所」2024年8月1日時点、2026年12月25日取得。[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) に基づき加工。原CSVは data/ に同梱。
- [市の避難場所・避難所案内](https://www.city.shibata.lg.jp/kurashi/iza/sonae/1010455/1007159.html)、[市ハザードマップ](https://www.city.shibata.lg.jp/kurashi/iza/sonae/1008873/1008875.html)。
- 背景：[地理院タイル（淡色地図）](https://maps.gsi.go.jp/development/ichiran.html)。Leaflet（BSD-2-Clause、vendor/LICENSE-Leaflet.txt）。地図タイルは再配布せず必要時に取得。
- UI：Evangelion-inspired console design（[anime-design-skills](https://github.com/TakuroFukamizu/anime-design-skills) の実用端末の設計原則を参考）。公式ロゴ・画像・フォントは使用していません。

## ローカル起動・再現

Python 3で `python tools/convert.py` を実行するとJSONを再生成できます（data/の原CSVを使用）。

```sh
python tools/test_data.py
python -m http.server 8381
```

ブラウザで http://localhost:8381/ を開いてください。UIのテストスクリプトは tools/test_ui.py（Python Playwright / Chromium）に収録。位置情報はHTTPSまたはlocalhostで、ユーザーの許可が必要です。データの更新時には変換・件数テストと公式の最新案内との照合を行ってください。
