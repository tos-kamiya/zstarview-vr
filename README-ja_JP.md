# zstarview-vr

AI支援により開発された Python 製星空ビューア「zstarview」を
WebXR へ移植する実験的プロトタイプです。

## 観測地点

| 眺め | 観測地点 | 説明 |
| --- | --- | --- |
| <a href="https://tos-kamiya.github.io/zstarview-vr/"><img src="docs/images/thumb-tokyo.jpg" alt="東京駅付近からの眺め" width="120" height="120"></a> | [東京駅付近（日本、既定）](https://tos-kamiya.github.io/zstarview-vr/) | 北緯 35.681236°、東経 139.767125° の観測地点です。URL に地点名を付けない場合はここが開きます。 |
| <a href="https://tos-kamiya.github.io/zstarview-vr/jungfraujoch/"><img src="docs/images/thumb-jungfraujoch.jpg" alt="ユングフラウヨッホからの眺め" width="120" height="120"></a> | [ユングフラウヨッホ（スイス）](https://tos-kamiya.github.io/zstarview-vr/jungfraujoch/) | 本家ギャラリーと同じ観測地点（北緯 46.5475788°、東経 7.9789741°）です。アルプスの稜線、OpenStreetMap 由来の内陸水域、Overture Maps 由来の屋根を表示します。PC の初期視線は東向きで、仰角は 5° です。 |
| <a href="https://tos-kamiya.github.io/zstarview-vr/sydney/"><img src="docs/images/thumb-sydney.jpg" alt="シドニー・サーキュラーキーからの眺め" width="120" height="120"></a> | [シドニー・サーキュラーキー（オーストラリア）](https://tos-kamiya.github.io/zstarview-vr/sydney/) | 本家ギャラリーと同じ観測地点（南緯 33.8613593°、東経 151.2107193°）です。OpenStreetMap 由来のシドニー湾の海岸線と内陸水域、Overture Maps 由来の屋根を表示します。PC の初期視線は東向きで、仰角は 5° です。 |
| <a href="https://tos-kamiya.github.io/zstarview-vr/mtfuji/"><img src="docs/images/thumb-mtfuji.jpg" alt="山中湖から富士山方面の眺め" width="120" height="120"></a> | [山中湖（富士山を望む、日本）](https://tos-kamiya.github.io/zstarview-vr/mtfuji/) | 本家ギャラリーと同じ、山中湖東岸の観測地点（北緯 35.41968°、東経 138.90013°）です。富士山を含む稜線、OpenStreetMap 由来の内陸水域、Overture Maps 由来の屋根を表示します。PC の初期視線は南西向きで、仰角は 5° です。 |
| <a href="https://tos-kamiya.github.io/zstarview-vr/sagradafamilia/"><img src="docs/images/thumb-sagradafamilia.jpg" alt="サグラダ・ファミリアからの眺め" width="120" height="120"></a> | [サグラダ・ファミリア（スペイン、バルセロナ）](https://tos-kamiya.github.io/zstarview-vr/sagradafamilia/) | 本家ギャラリーと同じ、サグラダ・ファミリア脇の観測地点（北緯 41.40410°、東経 2.17384°）です。地中海の水平線、OpenStreetMap 由来の海岸線と内陸水域、Overture Maps 由来の屋根を表示します。PC の初期視線は南東向きで、仰角は 5° です。 |
| <a href="https://tos-kamiya.github.io/zstarview-vr/taipei101/"><img src="docs/images/thumb-taipei101.jpg" alt="台北101展望台からの眺め" width="120" height="120"></a> | [台北101展望台（台湾）](https://tos-kamiya.github.io/zstarview-vr/taipei101/) | 本家ギャラリーと同じ、台北101の展望台（地上 382 m、北緯 25.033964°、東経 121.564468°）からの眺めです。台北盆地を囲む稜線、OpenStreetMap 由来の内陸水域、眼下に広がる Overture Maps 由来の屋根を表示します。PC の初期視線は北東向きで、俯角は 5° です。 |
| <a href="https://tos-kamiya.github.io/zstarview-vr/manarola/"><img src="docs/images/thumb-manarola.jpg" alt="マナローラからの眺め" width="120" height="120"></a> | [マナローラ（イタリア）](https://tos-kamiya.github.io/zstarview-vr/manarola/) | 本家ギャラリーと同じ、チンクエ・テッレの村の観測地点（北緯 44.10761°、東経 9.72548°）です。村を囲む急斜面、リグリア海の水平線、OpenStreetMap 由来の海岸線、Overture Maps 由来の村の屋根を表示します。PC の初期視線は南東向きで、仰角は 5° です。 |

本リポジトリは、デスクトップ版（Python/Qt）から
ブラウザベースの没入型プロトタイプへの移行を進める
過程のマイルストーン・スナップショットです。

元のデスクトップアプリケーション：  
https://github.com/tos-kamiya/zstarview （Python/Qt 版）

## 使い方（VRモード）

Quest Browser で上のリストから観測地点を開き、**Enter VR** を選んで見回します。選んだ地点の現在の空を描き、恒星は Vmag 6.0 まで表示します。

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

Gaia画像は銀河座標の全天図で、星や天体より後ろに描画します。昼間は暗くなり、画像を読み込めない場合も星空表示は継続してステータスにエラーを表示します。

空の色には、デスクトップ版のRGB球面大気モデルを使用します。太陽の高度・方位からWeb Workerで再計算し、AOD550は0.15に固定しています。生成したテクスチャはデスクトップ、XR両眼で共有します。星を見やすくするため空の色を減光し、Gaia背景は薄く重ねます。初期解像度128×64は計測用の設定で、Questでの性能とデスクトップ版との色の一致は実機検証が必要です。生成に失敗した場合は従来の手続き型スカイを表示します。
天の赤道上では周極星境界が極の一点に退化するため、その境界線は表示しません。
恒星検索と選択天体への継続的な誘導表示は削除しました。名前付き恒星のラベルと、恒星へのポインター操作によるアステリズム強調は引き続き利用できます。

地平線の下を向くと、地球を透かして見た遠い側の景色が表示されます。昼側は陸地と海洋を淡く塗り分け、夜側は海岸線と都市のあかりを表示します。PC と VR の両方で、現在の太陽の位置に合わせて昼夜の境界が動きます。

地平線付近の細い線は、東京の観測地点から見た主稜線と距離帯ごとの副稜線です。Copernicus DEM GLO-90 から計算した全周のデータを同梱しています。

水色の線は、海岸線、川などの内陸水域の輪郭、海面の円弧です。稜線と同じ距離スケールで 3D 配置します。水域データは © OpenStreetMap contributors、ライセンスは [ODbL](https://www.openstreetmap.org/copyright) です。

東京の観測地点周辺の建物は、淡い屋根ポリゴンで描きます。[Project PLATEAU](https://www.mlit.go.jp/plateau/) のデータを加工し、地形と同じ距離スケールで 3D 配置しています。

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

同じ URL を開き、矢印キーで見回します。左右で方位、上下で仰角を変えます。

## ライセンス

地球ガイドの陸地と海岸線にはパブリックドメインの Natural Earth データを使用しています。VIIRS 夜間光データの出典、加工内容、ライセンスは[開発者向け資料](./DEVELOPER_NOTES.md#earth-guide-assets)に記載しています。

このプロジェクトは MIT License で提供されています。

- [LICENSE](./LICENSE)

データソースのライセンス（zstarview データセット由来）:

- 恒星カタログ（生成元データ）: Hipparcos and Tycho Catalogues (ESA 1997) および Tycho-2 Catalogue (Hog et al. 2000), via CDS Strasbourg  
  Source（Hipparcos/Tycho）: https://cdsarc.cds.unistra.fr/ftp/I/239/  
  Source（Tycho-2）: https://cdsarc.cds.unistra.fr/ftp/I/259/  
  zstarview 側のライセンス注記: ODbL または CC BY-NC 3.0 IGO（非商用）
- 深宇宙天体データ（`public/data/dso.csv`）: OpenNGC（PyOngc 経由）  
  Source: https://github.com/mattiaverga/OpenNGC  
  License: CC BY-SA 4.0

## 開発者向け情報

ビルド・開発・セットアップの詳細は以下を参照してください。

- [DEVELOPER_NOTES.md](./DEVELOPER_NOTES.md)

## 謝辞

このプロジェクトは Google Gemini 3 および OpenAI GPT-5（Codex）の支援を受けて開発されました。
