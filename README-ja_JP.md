# zstarview-vr

AI支援により開発された Python 製星空ビューア「zstarview」を
WebXR へ移植する実験的プロトタイプです。

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/images/screenshot-tokyotower-timelapse.jpg" alt="東京タワーを見上げながらのタイムラプス表示" width="100%"><br><sub>東京タワーを見上げながらのタイムラプス</sub></td>
    <td align="center" width="33%"><img src="docs/images/screenshot-tokyo-evening.jpg" alt="東京駅周辺の建物に囲まれた夕方の空" width="100%"><br><sub>東京駅周辺の建物に囲まれた夕方の空</sub></td>
    <td align="center" width="33%"><img src="docs/images/screenshot-mtfuji-twilight.jpg" alt="山中湖から望む富士山・天の川・地球ガイド" width="100%"><br><sub>山中湖から望む富士山・天の川・地球ガイド</sub></td>
  </tr>
</table>

## 観測地点

<table>
  <tr>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/sydney/"><img src="docs/images/thumb-sydney.jpg" alt="シドニー・サーキュラーキーからの眺め" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/sydney/">シドニー・サーキュラーキー（オーストラリア）</a><br>南緯 33.8613593°、東経 151.2107193°</sub></td>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/"><img src="docs/images/thumb-tokyo.jpg" alt="東京駅付近からの眺め" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/">東京駅付近（日本、既定）</a><br>北緯 35.681236°、東経 139.767125°</sub></td>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/tokyotower/"><img src="docs/images/thumb-tokyotower.jpg" alt="東京タワー付近からの眺め" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/tokyotower/">東京タワー付近（日本）</a><br>北緯 35.65691967°、東経 139.74599241°</sub></td>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/mtfuji/"><img src="docs/images/thumb-mtfuji.jpg" alt="山中湖から富士山方面の眺め" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/mtfuji/">山中湖（富士山を望む、日本）</a><br>北緯 35.41968°、東経 138.90013°</sub></td>
  </tr>
  <tr>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/matsue/"><img src="docs/images/thumb-matsue.jpg" alt="松江駅からの眺め" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/matsue/">松江駅（日本）</a><br>北緯 35.4641778°、東経 133.0628539°</sub></td>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/izumo/"><img src="docs/images/thumb-izumo.jpg" alt="出雲大社前駅からの眺め" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/izumo/">出雲大社前駅（日本）</a><br>北緯 35.393227°、東経 132.687136°</sub></td>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/taipei101/"><img src="docs/images/thumb-taipei101.jpg" alt="台北101展望台からの眺め" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/taipei101/">台北101展望台（台湾）</a><br>北緯 25.033964°、東経 121.564468°</sub></td>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/marinabay/"><img src="docs/images/thumb-marinabay.jpg" alt="マリーナベイ（シンガポール）" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/marinabay/">マリーナベイ（シンガポール）</a><br>北緯 1.28815°、東経 103.85905°</sub></td>
  </tr>
  <tr>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/burjkhalifa/"><img src="docs/images/thumb-burjkhalifa.jpg" alt="ブルジュ・ハリファ付近（アラブ首長国連邦、ドバイ）" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/burjkhalifa/">ブルジュ・ハリファ付近（アラブ首長国連邦、ドバイ）</a><br>北緯 25.1957°、東経 55.27518°</sub></td>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/manarola/"><img src="docs/images/thumb-manarola.jpg" alt="マナローラからの眺め" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/manarola/">マナローラ（イタリア）</a><br>北緯 44.10761°、東経 9.72548°</sub></td>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/jungfraujoch/"><img src="docs/images/thumb-jungfraujoch.jpg" alt="ユングフラウヨッホからの眺め" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/jungfraujoch/">ユングフラウヨッホ（スイス）</a><br>北緯 46.5475788°、東経 7.9789741°</sub></td>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/sagradafamilia/"><img src="docs/images/thumb-sagradafamilia.jpg" alt="サグラダ・ファミリアからの眺め" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/sagradafamilia/">サグラダ・ファミリア（スペイン、バルセロナ）</a><br>北緯 41.40410°、東経 2.17384°</sub></td>
  </tr>
  <tr>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/westminster/"><img src="docs/images/thumb-westminster.jpg" alt="ウェストミンスター橋（イギリス、ロンドン）" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/westminster/">ウェストミンスター橋（イギリス、ロンドン）</a><br>北緯 51.5008257°、西経 0.1209896°</sub></td>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/uyuni/"><img src="docs/images/thumb-uyuni.jpg" alt="ウユニ塩湖からの眺め" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/uyuni/">ウユニ塩湖（ボリビア）</a><br>南緯 20.2042644°、西経 67.5149954°</sub></td>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/atlanta/"><img src="docs/images/thumb-atlanta.jpg" alt="アトランタからの眺め" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/atlanta/">アトランタ（アメリカ、ジョージア州）</a><br>北緯 33.660109°、西経 84.4102046°</sub></td>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/bliss/"><img src="docs/images/thumb-bliss.jpg" alt="ブリスの丘からの眺め" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/bliss/">ブリスの丘（アメリカ、カリフォルニア州）</a><br>北緯 38.24858°、西経 122.41077°</sub></td>
  </tr>
  <tr>
    <td align="center" width="25%"><a href="https://tos-kamiya.github.io/zstarview-vr/maunakea/"><img src="docs/images/thumb-maunakea.jpg" alt="マウナケア（アメリカ、ハワイ州）" width="100%"></a><br><sub><a href="https://tos-kamiya.github.io/zstarview-vr/maunakea/">マウナケア（アメリカ、ハワイ州）</a><br>北緯 19.8207°、西経 155.4681°</sub></td>
    <td></td>
    <td></td>
    <td></td>
  </tr>
</table>

本リポジトリは、デスクトップ版（Python/Qt）から
ブラウザベースの没入型プロトタイプへの移行を進める
過程のマイルストーン・スナップショットです。

元のデスクトップアプリケーション：  
https://github.com/tos-kamiya/zstarview （Python/Qt 版）

## 使い方（VRモード）

Quest Browser で上のリストから観測地点を開き、**Enter VR** を選んで見回します。選んだ地点の現在の空を描き、恒星は Vmag 7.0 まで表示します。コントローラの**グリップボタン（中指側）を長押し**している間は、未来方向へ 500 倍速のタイムラプス・プレビュー（3D の星・太陽・月・惑星の軌跡付き）を表示し、離すと即座に現在時刻へ戻ります。

視点の高さ（身長）は地面から 3.0 m として扱います（台北101展望台では、展望台の 382 m に 3.0 m を加えた 385 m）。デスクトップ版 zstarview は 1.7 m ですが、VR で近くの地形・水域・屋根の線が地平線付近に密集しないよう、高めにしています。

## 新機能: VR 中心ラベル用リングパネル

VR では、視界中心付近のラベル混雑を減らすために、中心ラベル用のリングパネルを表示します。

- 太陽、月、惑星、名前付き恒星が中心ターゲット領域に入ると、ラベルは天球上ではなく透明なドーナツ状 HUD パネルに表示されます。
- 対象が 1 つだけのときは、ラベルは不用意に動かないよう常にパネル上端に表示されます。
- 対象が複数あるときは、そのグループ内での相対方向に基づいてリング上へ配置されます。
- コントローラのトリガーを握っている間は、中心ターゲット領域とリングパネル自体がコントローラのポインタ方向に追従します。
- 対象天体の位置には補助リングを表示し、パネル本体は意図的にかなり薄く表示しています。

関連するマーカー挙動:

- 太陽はクロスヘア型のゲージマーカー、月は月齢ディスクで表示されます。
- 惑星は既存マーカーに加えてクロスヘア型ゲージマーカーを重ねて表示します。
- 太陽系ラベルは常時表示をやめ、必要時のみ中心リングパネル上に表示します。

月は白い円盤と黒い影で月齢を表します。位相と向きは太陽系位置と同じ観測時刻で計算し、見やすさのため描画直径を実際の角直径の1.8倍にしています。

Gaia DR4 画像は銀河座標の全天図で、星や天体より後ろに描画します。昼間は暗くなり、画像を読み込めない場合も星空表示は継続してステータスにエラーを表示します。

空の色には、デスクトップ版のRGB球面大気モデルを使用します。太陽の高度・方位からWeb Workerで再計算し、AOD550は0.15に固定しています。生成したテクスチャはデスクトップ、XR両眼で共有します。星を見やすくするため空の色を減光し、Gaia背景は薄く重ねます。初期解像度128×64は計測用の設定で、Questでの性能とデスクトップ版との色の一致は実機検証が必要です。生成に失敗した場合は従来の手続き型スカイを表示します。
天の赤道上では周極星境界が極の一点に退化するため、その境界線は表示しません。
恒星検索と選択天体への継続的な誘導表示は削除しました。名前付き恒星のラベルと、恒星へのポインター操作によるアステリズム強調は引き続き利用できます。

地平線の下を向くと、地球を透かして見た遠い側の景色が表示されます。昼側は陸地と海洋を淡く塗り分け、夜側は海岸線と都市のあかりを表示します。PC と VR の両方で、現在の太陽の位置に合わせて昼夜の境界が動きます。

地平線付近の細い線は、観測地点から見た距離帯ごとの稜線です。各稜線はその距離帯の奥行きに配置します。Copernicus DEM GLO-90 から計算した全周のデータを同梱しています。

水色の線は、海岸線、川などの内陸水域の輪郭、海面や内陸水面の円弧です。稜線と同じ距離スケールで 3D 配置します。元データには OpenStreetMap の内陸水域ポリゴンと、海岸線・海域マスクに使用する [OSM Water Polygons](https://osmdata.openstreetmap.de/data/water-polygons.html) が含まれます。これらは © OpenStreetMap contributors、ライセンスは [ODbL](https://www.openstreetmap.org/copyright) です。水面の高さの推定には Copernicus DEM GLO-90 を使用しています。

建物データのある地点では、周辺の建物を淡い屋根ポリゴンで描きます。地点に応じて [Project PLATEAU](https://www.mlit.go.jp/plateau/) または [Overture Maps Buildings](https://docs.overturemaps.org/guides/buildings/) のデータを加工し、地形と同じ距離スケールで 3D 配置しています。Overture の建物データには © OpenStreetMap contributors のデータが含まれ、[Open Database License](https://opendatacommons.org/licenses/odbl/1-0/) で提供されています。データの出典については [Overture のクレジットとライセンス](https://docs.overturemaps.org/attribution/)を参照してください。

## 新機能: 星座（アステリズム）オーバーレイ（zstarview から移植）

- アステリズムは常時うっすら表示され、有名恒星にポインターを合わせると対応する線パターンを明るく強調表示します。
- 同じ恒星に複数のアステリズムがある場合は、3秒ごとに切り替えて表示します。
- アステリズム定義は zstarview と同じ HIP/source-id ベースで取り込んでいます。

取り込み済みアステリズム:

- 冬: `Winter Triangle`（冬の大三角）, `Orion's Belt`（オリオンの三ツ星）, `Winter Hexagon`（冬のダイヤモンド）, `Southern Cross`（南十字）, `Southern Pointers`（南十字のポインター）, `Diamond Cross`（ダイヤモンドクロス）, `False Cross`（偽南十字）
- 春: `Big Dipper`（北斗七星）, `Little Dipper`（こぐま座のひしゃく）, `Spring Triangle`（春の大三角）, `Arc to Arcturus`（アルクトゥールスへの弧）, `Leo Sickle`（しし座の鎌）, `Southern Triangle`（南の三角）
- 夏: `Summer Triangle`（夏の大三角）, `Northern Cross`（北十字）, `Teapot`（ティーポット）, `Keystone`（ヘルクレスの要石）
- 秋: `Great Square of Pegasus`（ペガススの四辺形）, `Circlet of Pisces`（うお座の環）, `Water Jar of Aquarius`（みずがめ座の水がめ）, `Cassiopeia W`（カシオペヤのW）, `House of Cepheus`（ケフェウスの家）, `Job's Coffin`（ヨブの棺）

## 使い方（デスクトップモード）

同じ URL を開き、矢印キーで見回します。左右で方位、上下で仰角を変えます。修飾キーなしの **`F` キーを長押し**している間は、未来方向へ 500 倍速のタイムラプス・プレビュー（3D の星・太陽・月・惑星の軌跡付き）を表示し、離すと即座に現在時刻へ戻ります。

## ライセンス

地球ガイドの陸地と海岸線にはパブリックドメインの Natural Earth データを使用しています。夜間光には、[Colorado School of Mines の Payne Institute for Public Policy、Earth Observation Group](https://eogdata.mines.edu/products/vnl/) が作成した 2025 年の VIIRS データを加工して使用しています。ライセンスは [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) です。加工内容は[開発者向け資料](./DEVELOPER_NOTES.md#earth-guide-assets)に記載しています。

このプロジェクトのコードは MIT License で提供されています。

- [LICENSE](./LICENSE)

データソースとライセンス:

- 水域・海岸線：© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。[OSM Water Polygons](https://osmdata.openstreetmap.de/data/water-polygons.html) を含み、[Open Database License](https://opendatacommons.org/licenses/odbl/1-0/) で提供されています。
- 建物：地点に応じて、Open Database License の [Overture Maps Buildings](https://docs.overturemaps.org/attribution/)（© OpenStreetMap contributors のデータを含む）、または加工した [Project PLATEAU](https://www.mlit.go.jp/plateau/site-policy/) の 3D 都市モデルを使用しています。
- 地形：加工した [Copernicus DEM GLO-90](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM) データを使用しています。

- 恒星カタログ（生成元データ）: Hipparcos new reduction (van Leeuwen 2007) および Tycho-2 Catalogue (Hog et al. 2000), via CDS Strasbourg
  Source（Hipparcos new reduction）: https://cdsarc.cds.unistra.fr/ftp/I/311/
  Source（Tycho-2）: https://cdsarc.cds.unistra.fr/ftp/I/259/  
  zstarview 側のライセンス注記: ODbL または CC BY-NC 3.0 IGO（非商用）
- 深宇宙天体データ（`public/data/dso.csv`）: OpenNGC（PyOngc 経由）  
  Source: https://github.com/mattiaverga/OpenNGC  
  License: CC BY-SA 4.0
- 拡散全天背景（`public/data/gaia-dr4-colour-2048x1024.png`）：[ESA Gaia DR4 colour map](https://www.esa.int/media/about-us/directorates/science/gaia/the-milky-way-in-full-colour-from-gaia-s-data-release-4)（ESA/Gaia/DPAC、謝辞：Sandro Moreira, Andre Moitinho (Faculty of Sciences of the University of Lisbon), Gaia Archive Visualisation Service (GAVS)）。ライセンスは [CC BY-SA 3.0 IGO](https://creativecommons.org/licenses/by-sa/3.0/igo/) または ESA Standard Licence。

## 開発者向け情報

ビルド・開発・セットアップの詳細は以下を参照してください。

- [DEVELOPER_NOTES.md](./DEVELOPER_NOTES.md)
- [Adding a Viewing Site](./docs/adding-a-viewing-site.md)：zstarview を使った観測地点の準備と公開を支援する AI コーディングエージェント向け手順（英語）
- [リリースノート](./release-notes.md)（英語）

## 謝辞

このプロジェクトの開発を支援してくれた Gemini、Codex、Claude に感謝します。
