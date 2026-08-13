/* === Base nutricional demostrativa por 100 g ===
   En Flutter, esta data iría en una tabla de la DB o un JSON asset. */
;(function(){
const baseFoods = [
{name:"Acelga",e:19,p:1.8,c:3.7,f:1.6,ca:51,fe:1.8,mg:81,k:379,zn:.36,na:213,leu:185,lys:80,thr:60,trp:30,val:85,ile:70,met:35,phe:65,hist:30,lut:3.9,zea:.2,vc:30},
{name:"Pimentón amarillo",e:27,p:1,c:6.3,f:1.4,ca:7,fe:.4,mg:12,k:212,zn:.25,na:2,leu:70,lys:40,thr:35,trp:10,val:45,ile:35,met:15,phe:35,hist:15,lut:.3,zea:.7,vc:90},
{name:"Huevo",e:143,p:12.6,c:1.1,f:0,ca:56,fe:1.8,mg:12,k:138,zn:1.3,na:142,leu:1000,lys:900,thr:500,trp:170,val:680,ile:550,met:390,phe:550,hist:290,lut:.5,zea:.5,vc:0},
{name:"Aguacate",e:160,p:2,c:8.5,f:6.7,ca:12,fe:.6,mg:29,k:485,zn:.64,na:7,leu:143,lys:147,thr:77,trp:25,val:108,ile:78,met:35,phe:82,hist:52,lut:.3,zea:.03,vc:10},
{name:"Espinaca",e:23,p:2.9,c:3.6,f:2.2,ca:99,fe:2.7,mg:79,k:558,zn:.53,na:79,leu:160,lys:120,thr:90,trp:30,val:110,ile:90,met:35,phe:85,hist:35,lut:12,zea:.4,vc:28},
{name:"Tomate",e:18,p:.9,c:3.9,f:1.5,ca:10,fe:.3,mg:11,k:237,zn:.17,na:5,leu:50,lys:25,thr:30,trp:8,val:35,ile:30,met:10,phe:25,hist:12,lut:.1,zea:.1,vc:14},
{name:"Pollo",e:165,p:31,c:0,f:0,ca:15,fe:1,mg:29,k:256,zn:1,na:74,leu:2500,lys:2700,thr:1300,trp:400,val:1600,ile:1300,met:800,phe:1200,hist:700,lut:0,zea:0,vc:0},
{name:"Arroz cocido",e:130,p:2.7,c:28,f:.4,ca:10,fe:.2,mg:12,k:35,zn:.5,na:1,leu:100,lys:55,thr:55,trp:20,val:90,ile:70,met:35,phe:80,hist:30,lut:0,zea:0,vc:0},
{name:"Ajo",e:149,p:6.4,c:33,f:2.1,ca:181,fe:1.7,mg:25,k:401,zn:1.2,na:17,leu:300,lys:300,thr:150,trp:50,val:200,ile:150,met:70,phe:150,hist:60,lut:0,zea:0,vc:31},
{name:"Cebolla",e:40,p:1.1,c:9.3,f:1.7,ca:23,fe:.2,mg:10,k:146,zn:.17,na:4,leu:50,lys:40,thr:35,trp:10,val:35,ile:30,met:10,phe:25,hist:12,lut:.02,zea:.01,vc:7.4},
{name:"Lentejas cocidas",e:116,p:9,c:20,f:7.9,ca:19,fe:3.3,mg:36,k:369,zn:1.3,na:2,leu:630,lys:630,thr:330,trp:90,val:430,ile:380,met:120,phe:430,hist:200,lut:0,zea:0,vc:2},
{name:"Yogur natural",e:59,p:10,c:3.6,f:0,ca:121,fe:.1,mg:11,k:155,zn:.6,na:46,leu:1000,lys:900,thr:500,trp:140,val:650,ile:550,met:280,phe:550,hist:230,lut:0,zea:0,vc:1},
{name:"Banano",e:89,p:1.1,c:22.8,f:2.6,ca:5,fe:.3,mg:27,k:358,zn:.2,na:1,leu:68,lys:60,thr:38,trp:10,val:50,ile:40,met:12,phe:48,hist:30,lut:0.2,zea:0,vc:8.7},
{name:"Naranja",e:47,p:.9,c:11.8,f:2.4,ca:40,fe:.1,mg:10,k:181,zn:.07,na:0,leu:30,lys:30,thr:20,trp:8,val:25,ile:20,met:12,phe:25,hist:12,lut:.1,zea:.05,vc:53},
{name:"Salmón",e:208,p:20,c:0,f:0,ca:9,fe:.3,mg:27,k:363,zn:.6,na:59,leu:1700,lys:1900,thr:900,trp:250,val:1100,ile:900,met:600,phe:850,hist:500,lut:0,zea:0,vc:0}
];

window.baseFoods = baseFoods;
})();