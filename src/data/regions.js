/* === Perfiles regionales (ingredientes típicos por país) ===
   En Flutter, esto puede ser un JSON asset cargado por región. */
;(function(){
const regionalFoods = {
"Venezuela":[
{name:"Auyama",e:34,p:1,c:8,f:1.5,ca:21,fe:.8,mg:12,k:340,zn:.2,na:1,leu:50,lys:40,thr:30,trp:10,val:40,ile:30,met:12,phe:30,hist:12,lut:1,zea:.5,vc:20},
{name:"Caraota negra",e:130,p:8.7,c:23,f:8.4,ca:55,fe:2.9,mg:70,k:355,zn:1.2,na:5,leu:550,lys:560,thr:300,trp:80,val:380,ile:330,met:110,phe:380,hist:180,lut:0,zea:0,vc:2},
{name:"Yuca",e:160,p:1.4,c:38,f:1.8,ca:16,fe:.3,mg:21,k:271,zn:.3,na:14,leu:40,lys:30,thr:20,trp:8,val:30,ile:25,met:10,phe:25,hist:10,lut:0,zea:0,vc:21},
{name:"Plátano maduro",e:122,p:1.3,c:32,f:1.7,ca:3,fe:.4,mg:28,k:499,zn:.1,na:2,leu:50,lys:40,thr:25,trp:8,val:35,ile:28,met:12,phe:35,hist:15,lut:.3,zea:0,vc:18},
{name:"Queso blanco",e:380,p:18,c:3,f:0,ca:560,fe:.5,mg:20,k:80,zn:2.5,na:580,leu:1400,lys:1300,thr:700,trp:200,val:900,ile:800,met:400,phe:900,hist:400,lut:0,zea:0,vc:0},
{name:"Mango",e:60,p:.8,c:15,f:1.6,ca:11,fe:.2,mg:10,k:168,zn:.1,na:1,leu:40,lys:35,thr:25,trp:8,val:30,ile:25,met:10,phe:25,hist:12,lut:0,zea:.3,vc:36},
{name:"Papelón",e:312,p:.5,c:80,f:0,ca:60,fe:3,mg:20,k:300,zn:.5,na:20,leu:0,lys:0,thr:0,trp:0,val:0,ile:0,met:0,phe:0,hist:0,lut:0,zea:0,vc:0},
{name:"Ají dulce",e:31,p:1,c:7,f:1.5,ca:10,fe:.4,mg:11,k:210,zn:.2,na:2,leu:40,lys:30,thr:25,trp:8,val:30,ile:25,met:10,phe:25,hist:12,lut:.2,zea:.4,vc:80},
{name:"Cilantro",e:23,p:2.1,c:3.7,f:2.8,ca:67,fe:1.8,mg:26,k:521,zn:.5,na:46,leu:80,lys:70,thr:50,trp:15,val:60,ile:50,met:20,phe:50,hist:25,lut:0,zea:0,vc:27}
],
"México":[
{name:"Frijoles negros",e:130,p:8.9,c:24,f:8.7,ca:54,fe:2.1,mg:70,k:355,zn:1,na:5,leu:540,lys:550,thr:300,trp:80,val:370,ile:330,met:110,phe:370,hist:180,lut:0,zea:0,vc:2},
{name:"Tortilla de maíz",e:218,p:5.7,c:45,f:5,ca:81,fe:.7,mg:35,k:90,zn:.6,na:5,leu:200,lys:80,thr:120,trp:20,val:140,ile:130,met:60,phe:150,hist:70,lut:0,zea:0,vc:0},
{name:"Chile poblano",e:32,p:1.3,c:7.4,f:2.6,ca:12,fe:.5,mg:13,k:230,zn:.2,na:3,leu:50,lys:40,thr:30,trp:10,val:40,ile:30,met:12,phe:30,hist:12,lut:.2,zea:.4,vc:70},
{name:"Aguacate hass",e:160,p:2,c:8.5,f:6.7,ca:12,fe:.6,mg:29,k:485,zn:.64,na:7,leu:143,lys:147,thr:77,trp:25,val:108,ile:78,met:35,phe:82,hist:52,lut:.3,zea:.03,vc:10},
{name:"Nopal",e:22,p:1.7,c:4.4,f:3.6,ca:164,fe:.7,mg:52,k:340,zn:.3,na:8,leu:60,lys:50,thr:40,trp:12,val:45,ile:40,met:15,phe:40,hist:18,lut:0,zea:0,vc:14},
{name:"Jitomate",e:18,p:.9,c:3.9,f:1.5,ca:10,fe:.3,mg:11,k:237,zn:.17,na:5,leu:50,lys:25,thr:30,trp:8,val:35,ile:30,met:10,phe:25,hist:12,lut:.1,zea:.1,vc:14},
{name:"Cilantro mexicano",e:23,p:2.1,c:3.7,f:2.8,ca:67,fe:1.8,mg:26,k:521,zn:.5,na:46,leu:80,lys:70,thr:50,trp:15,val:60,ile:50,met:20,phe:50,hist:25,lut:0,zea:0,vc:27},
{name:"Lima",e:30,p:.7,c:11,f:2.8,ca:33,fe:.6,mg:6,k:102,zn:.1,na:2,leu:20,lys:20,thr:15,trp:5,val:18,ile:15,met:8,phe:18,hist:8,lut:0,zea:.1,vc:29},
{name:"Pepino",e:15,p:.7,c:3.6,f:.5,ca:16,fe:.3,mg:13,k:147,zn:.2,na:2,leu:30,lys:25,thr:20,trp:6,val:25,ile:20,met:8,phe:20,hist:10,lut:0,zea:0,vc:9}
],
"Japón":[
{name:"Arroz japonés",e:130,p:2.7,c:28,f:.4,ca:10,fe:.2,mg:12,k:35,zn:.5,na:1,leu:100,lys:55,thr:55,trp:20,val:90,ile:70,met:35,phe:80,hist:30,lut:0,zea:0,vc:0},
{name:"Edamame",e:121,p:11,c:9,f:5.2,ca:63,fe:2.3,mg:64,k:436,zn:1,na:6,leu:770,lys:640,thr:380,trp:100,val:480,ile:420,met:140,phe:480,hist:230,lut:0,zea:0,vc:10},
{name:"Pasta de soya (tofu)",e:76,p:8,c:1.9,f:.3,ca:350,fe:5.4,mg:30,k:121,zn:.8,na:7,leu:600,lys:540,thr:320,trp:90,val:400,ile:350,met:120,phe:400,hist:200,lut:0,zea:0,vc:.5},
{name:"Alga nori",e:35,p:5.8,c:5,f:2.4,ca:70,fe:1.8,mg:120,k:350,zn:.5,na:48,leu:200,lys:180,thr:120,trp:30,val:140,ile:120,met:50,phe:130,hist:60,lut:0,zea:0,vc:3},
{name:"Caballa",e:205,p:20,c:0,f:0,ca:12,fe:1.4,mg:33,k:345,zn:.7,na:90,leu:1600,lys:1800,thr:850,trp:230,val:1100,ile:900,met:600,phe:850,hist:500,lut:0,zea:0,vc:1},
{name:"Daikon",e:18,p:.6,c:4.1,f:1.6,ca:27,fe:.4,mg:15,k:227,zn:.2,na:21,leu:20,lys:18,thr:12,trp:4,val:18,ile:15,met:6,phe:15,hist:7,lut:0,zea:0,vc:22},
{name:"Shiitake",e:34,p:1.8,c:7,f:2.5,ca:2,fe:.4,mg:9,k:170,zn:.4,na:4,leu:80,lys:70,thr:50,trp:15,val:60,ile:50,met:20,phe:55,hist:25,lut:0,zea:0,vc:1},
{name:"Sésamo",e:573,p:18,c:23,f:11.8,ca:975,fe:14.6,mg:351,k:468,zn:7.8,na:11,leu:1300,lys:520,thr:650,trp:200,val:900,ile:800,met:380,phe:850,hist:400,lut:0,zea:0,vc:0},
{name:"Té verde",e:1,p:.2,c:0,f:0,ca:0,fe:0,mg:0,k:0,zn:0,na:0,leu:0,lys:0,thr:0,trp:0,val:0,ile:0,met:0,phe:0,hist:0,lut:.6,zea:0,vc:.3}
],
"España":[
{name:"Garbanzo cocido",e:164,p:8.9,c:27,f:7.6,ca:49,fe:2.9,mg:48,k:291,zn:1.5,na:7,leu:640,lys:620,thr:340,trp:90,val:440,ile:390,met:130,phe:440,hist:210,lut:0,zea:0,vc:1},
{name:"Jamón serrano",e:145,p:29,c:1,f:0,ca:11,fe:1.4,mg:22,k:250,zn:1.8,na:2400,leu:2200,lys:2400,thr:1200,trp:350,val:1500,ile:1300,met:700,phe:1100,hist:600,lut:0,zea:0,vc:0},
{name:"Aceituna",e:145,p:1,c:4,f:3.4,ca:50,fe:.5,mg:11,k:9,zn:.2,na:735,leu:30,lys:25,thr:20,trp:6,val:25,ile:20,met:8,phe:22,hist:10,lut:.5,zea:0,vc:0},
{name:"Pan integral",e:247,p:13,c:41,f:7,ca:107,fe:2.5,mg:50,k:220,zn:1.7,na:540,leu:480,lys:280,thr:250,trp:90,val:380,ile:320,met:140,phe:400,hist:190,lut:0,zea:0,vc:0},
{name:"Pimiento rojo",e:31,p:1,c:6,f:2.1,ca:7,fe:.4,mg:12,k:212,zn:.25,na:2,leu:70,lys:40,thr:35,trp:10,val:45,ile:35,met:15,phe:35,hist:15,lut:.5,zea:.7,vc:128},
{name:"Atún",e:144,p:23,c:0,f:0,ca:10,fe:1,mg:30,k:252,zn:.6,na:39,leu:1900,lys:2100,thr:1000,trp:280,val:1300,ile:1100,met:700,phe:1000,hist:600,lut:0,zea:0,vc:0},
{name:"Vino tinto",e:85,p:.1,c:2.6,f:0,ca:8,fe:.5,mg:10,k:71,zn:.1,na:4,leu:0,lys:0,thr:0,trp:0,val:0,ile:0,met:0,phe:0,hist:0,lut:0,zea:0,vc:0}
],
"India":[
{name:"Lenteja roja (dal)",e:116,p:9,c:20,f:7.9,ca:19,fe:3.3,mg:36,k:369,zn:1.3,na:2,leu:630,lys:630,thr:330,trp:90,val:430,ile:380,met:120,phe:430,hist:200,lut:0,zea:0,vc:2},
{name:"Garbanzo (chana)",e:164,p:8.9,c:27,f:7.6,ca:49,fe:2.9,mg:48,k:291,zn:1.5,na:7,leu:640,lys:620,thr:340,trp:90,val:440,ile:390,met:130,phe:440,hist:210,lut:0,zea:0,vc:1},
{name:"Arroz basmati",e:130,p:2.7,c:28,f:.4,ca:10,fe:.2,mg:12,k:35,zn:.5,na:1,leu:100,lys:55,thr:55,trp:20,val:90,ile:70,met:35,phe:80,hist:30,lut:0,zea:0,vc:0},
{name:"Ghee",e:900,p:0,c:0,f:0,ca:0,fe:0,mg:0,k:0,zn:0,na:0,leu:0,lys:0,thr:0,trp:0,val:0,ile:0,met:0,phe:0,hist:0,lut:0,zea:0,vc:0},
{name:"Cúrcuma",e:312,p:8,c:65,f:21,ca:150,fe:18,mg:182,k:2000,zn:4,na:38,leu:0,lys:0,thr:0,trp:0,val:0,ile:0,met:0,phe:0,hist:0,lut:0,zea:0,vc:3},
{name:"Cardamomo",e:311,p:11,c:68,f:28,ca:383,fe:14,mg:229,k:1119,zn:7.5,na:18,leu:0,lys:0,thr:0,trp:0,val:0,ile:0,met:0,phe:0,hist:0,lut:0,zea:0,vc:21},
{name:"Coliflor",e:25,p:1.9,c:5,f:2.5,ca:22,fe:.4,mg:15,k:299,zn:.3,na:30,leu:80,lys:70,thr:50,trp:15,val:60,ile:50,met:20,phe:50,hist:25,lut:0,zea:0,vc:48},
{name:"Paner",e:296,p:25,c:3.6,f:0,ca:480,fe:.3,mg:15,k:75,zn:1.8,na:440,leu:1400,lys:1300,thr:700,trp:200,val:900,ile:800,met:400,phe:900,hist:400,lut:0,zea:0,vc:1}
],
"Mediterráneo":[
{name:"Aceite de oliva",e:884,p:0,c:0,f:0,ca:0,fe:0,mg:0,k:0,zn:0,na:2,leu:0,lys:0,thr:0,trp:0,val:0,ile:0,met:0,phe:0,hist:0,lut:0,zea:0,vc:0},
{name:"Garbanzo",e:164,p:8.9,c:27,f:7.6,ca:49,fe:2.9,mg:48,k:291,zn:1.5,na:7,leu:640,lys:620,thr:340,trp:90,val:440,ile:390,met:130,phe:440,hist:210,lut:0,zea:0,vc:1},
{name:"Berenjena",e:25,p:1,c:6,f:3,ca:9,fe:.2,mg:14,k:229,zn:.2,na:1,leu:40,lys:35,thr:25,trp:8,val:30,ile:25,met:10,phe:25,hist:12,lut:0,zea:0,vc:5},
{name:"Pimiento rojo",e:31,p:1,c:6,f:2.1,ca:7,fe:.4,mg:12,k:212,zn:.25,na:2,leu:70,lys:40,thr:35,trp:10,val:45,ile:35,met:15,phe:35,hist:15,lut:.5,zea:.7,vc:128},
{name:"Atún fresco",e:144,p:23,c:0,f:0,ca:10,fe:1,mg:30,k:252,zn:.6,na:39,leu:1900,lys:2100,thr:1000,trp:280,val:1300,ile:1100,met:700,phe:1000,hist:600,lut:0,zea:0,vc:0},
{name:"Quinoa",e:120,p:4.4,c:21,f:2.8,ca:17,fe:1.5,mg:64,k:172,zn:1.1,na:7,leu:330,lys:290,thr:170,trp:50,val:230,ile:200,met:90,phe:210,hist:100,lut:0,zea:0,vc:0},
{name:"Higos",e:249,p:3.3,c:64,f:9.8,ca:162,fe:.5,mg:68,k:680,zn:.5,na:1,leu:90,lys:80,thr:60,trp:20,val:70,ile:60,met:25,phe:60,hist:30,lut:0,zea:0,vc:2},
{name:"Almendras",e:579,p:21,c:22,f:12.5,ca:269,fe:3.7,mg:270,k:733,zn:3.2,na:1,leu:1500,lys:740,thr:760,trp:220,val:1000,ile:940,met:360,phe:1100,hist:520,lut:0,zea:0,vc:0}
],
"Brasil":[
{name:"Feijão",e:130,p:8.7,c:23,f:8.4,ca:55,fe:2.9,mg:70,k:355,zn:1.2,na:5,leu:550,lys:560,thr:300,trp:80,val:380,ile:330,met:110,phe:380,hist:180,lut:0,zea:0,vc:2},
{name:"Arroz blanco",e:130,p:2.7,c:28,f:.4,ca:10,fe:.2,mg:12,k:35,zn:.5,na:1,leu:100,lys:55,thr:55,trp:20,val:90,ile:70,met:35,phe:80,hist:30,lut:0,zea:0,vc:0},
{name:"Acai",e:70,p:2,c:4,f:2,ca:30,fe:.5,mg:10,k:100,zn:.3,na:5,leu:40,lys:30,thr:25,trp:8,val:30,ile:25,met:10,phe:25,hist:12,lut:0,zea:0,vc:0},
{name:"Mandioca",e:160,p:1.4,c:38,f:1.8,ca:16,fe:.3,mg:21,k:271,zn:.3,na:14,leu:40,lys:30,thr:20,trp:8,val:30,ile:25,met:10,phe:25,hist:10,lut:0,zea:0,vc:21},
{name:"Cupuaçu",e:51,p:1.5,c:11,f:2,ca:13,fe:.5,mg:18,k:230,zn:.2,na:3,leu:30,lys:25,thr:20,trp:6,val:20,ile:18,met:8,phe:20,hist:10,lut:0,zea:0,vc:23},
{name:"Castaña de Pará",e:656,p:14,c:12,f:7.5,ca:160,fe:2.4,mg:376,k:944,zn:4,na:3,leu:900,lys:520,thr:500,trp:160,val:700,ile:600,met:260,phe:700,hist:330,lut:0,zea:0,vc:.5}
]
};

const countryToRegion = {"VE":"Venezuela","MX":"México","JP":"Japón","ES":"España","IN":"India","IT":"Mediterráneo","GR":"Mediterráneo","PT":"Mediterráneo","FR":"Mediterráneo","BR":"Brasil","CO":"Venezuela","PE":"Venezuela","EC":"Venezuela","BO":"Venezuela","DO":"Venezuela","CU":"Venezuela","PR":"Venezuela","PA":"Venezuela","US":"Mediterráneo","GB":"Mediterráneo","DE":"Mediterráneo"};

window.regionalFoods = regionalFoods;
window.countryToRegion = countryToRegion;
})();