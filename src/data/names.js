// V0.12: bağımsızlıkta ve yönetim değişince değişen ülke adları ve başkentler.
// kod: [eski ad, yeni ad, kural, [boylam, enlem, eski başkent adı, yeni başkent adı] ]
// Kurallar: "bag" bağımsızlıkta, "sol" solcu, milliyetçi ya da askerî yönetim iktidara gelince, "azin" azınlık yönetimi bitince.
// "ad": ülke adı değişmez, yalnız başkentin adı değişir. Eski ad, sömürge tablosundaki adın ayraçsız biçimidir.
(function () {
  'use strict';
  CW.NAMES = {
    GHA: ['Altın Sahil', 'Gana', 'bag', [-0.2, 5.55, 'Akra', 'Akra']],
    MLI: ['Fransız Sudanı', 'Mali', 'bag', [-8, 12.65, 'Bamako', 'Bamako']],
    COD: ['Belçika Kongosu', 'Kongo (Kinşasa)', 'bag', [15.3, -4.32, 'Leopoldville', 'Kinşasa']],
    COG: ['Orta Kongo', 'Kongo (Brazavil)', 'bag', [15.24, -4.2, 'Brazavil', 'Brazavil']],
    CAF: ['Ubangi-Şari', 'Orta Afrika Cumhuriyeti', 'bag', [18.56, 4.39, 'Bangui', 'Bangui']],
    DJI: ['Fransız Somalisi', 'Cibuti', 'bag', [43.15, 11.59, 'Cibuti', 'Cibuti']],
    GNB: ['Portekiz Ginesi', 'Gine-Bissau', 'bag', [-15.6, 11.86, 'Bissau', 'Bissau']],
    GNQ: ['İspanyol Ginesi', 'Ekvator Ginesi', 'bag', [8.78, 3.75, 'Santa Isabel', 'Malabo']],
    ESH: ['İspanyol Sahrası', 'Batı Sahra', 'bag', [-13.2, 27.15, 'El Ayun', 'El Ayun']],
    TLS: ['Portekiz Timoru', 'Doğu Timor', 'bag', [125.57, -8.56, 'Dili', 'Dili']],
    ZMB: ['Kuzey Rodezya', 'Zambiya', 'bag', [28.28, -15.42, 'Lusaka', 'Lusaka']],
    MWI: ['Nyasaland', 'Malavi', 'bag', [35.32, -15.38, 'Zomba', 'Zomba']],
    TZA: ['Tanganika', 'Tanzanya', 'bag', [39.28, -6.8, 'Darüsselam', 'Darüsselam']],
    BWA: ['Beçuanaland', 'Botsvana', 'bag', [25.91, -24.65, 'Gaberones', 'Gaborone']],
    LSO: ['Basutoland', 'Lesotho', 'bag', [27.48, -29.31, 'Maseru', 'Maseru']],
    SML: ['İngiliz Somalisi', 'Somaliland', 'bag', [44.06, 9.56, 'Hargeisa', 'Hargeisa']],
    GUY: ['İngiliz Guyanası', 'Guyana', 'bag', [-58.16, 6.8, 'Georgetown', 'Georgetown']],
    BLZ: ['İngiliz Hondurası', 'Belize', 'bag', [-88.2, 17.5, 'Belize', 'Belize']],
    TTO: ['Trinidad', 'Trinidad ve Tobago', 'bag', [-61.52, 10.66, 'Port of Spain', 'Port of Spain']],
    VUT: ['Yeni Hebridler', 'Vanuatu', 'bag', [168.32, -17.74, 'Vila', 'Port Vila']],
    MYS: ['Malaya ve Kuzey Borneo', 'Malezya', 'bag', [101.69, 3.14, 'Kuala Lumpur', 'Kuala Lumpur']],
    ARE: ['Sahil Devletleri', 'Birleşik Arap Emirlikleri', 'bag', [54.37, 24.45, 'Abu Dabi', 'Abu Dabi']],
    ZWE: ['Güney Rodezya', 'Zimbabve', 'azin', [31.05, -17.83, 'Salisbury', 'Harare']],
    BEN: ['Dahomey', 'Benin', 'sol', [2.62, 6.5, 'Porto Novo', 'Porto Novo']],
    BFA: ['Yukarı Volta', 'Burkina Faso', 'sol', [-1.52, 12.37, 'Vagadugu', 'Vagadugu']],
    LKA: ['Seylan', 'Sri Lanka', 'sol', [79.86, 6.93, 'Kolombo', 'Kolombo']],
    TCD: ['Çad', 'Çad', 'ad', [15.05, 12.11, 'Fort-Lamy', 'Encemine']],
    GMB: ['Gambiya', 'Gambiya', 'ad', [-16.58, 13.45, 'Bathurst', 'Banjul']],
    MOZ: ['Mozambik', 'Mozambik', 'ad', [32.58, -25.97, 'Lourenço Marques', 'Maputo']],
    MDG: ['Madagaskar', 'Madagaskar', 'ad', [47.52, -18.91, 'Tananarive', 'Antananarivo']]
  };
})();
