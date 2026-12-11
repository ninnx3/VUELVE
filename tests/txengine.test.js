// Pruebas del motor de «Escribir o dictar».  Ejecutar:  node tests/txengine.test.js
// Carga el motor y los alimentos reales directamente desde index.html (sin dependencias).
const fs=require('fs'),path=require('path'),assert=require('assert');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const eng=html.slice(html.indexOf('/*TXE-START*/'),html.indexOf('/*TXE-END*/'));
const grp=html.match(/const SYN_GROUPS=(\[\[.*?\]\]);/s);
const synGroups=grp?eval(grp[1]):[];
const TXE=new Function(eng+';return makeTXE')()({synGroups});
// alimentos reales
const fa=html.indexOf('const FOODS=[\n'),fb=html.indexOf('].map(([n,k,p,c,g],i)',fa);
const rows=[...html.slice(fa,fb).matchAll(/\[(['"])((?:(?!\1)[^\\]|\\.)+)\1,([\d.]+),([\d.]+),([\d.]+),([\d.]+)\]/g)].map(m=>[m[0],m[2],m[3],m[4],m[5],m[6]]);
const ua=html.indexOf('const UNIDADES={'),ub=html.indexOf('};',ua);
const UNID=new Function('return '+html.slice(ua+'const UNIDADES='.length,ub+1))();
const pool=rows.map((m,i)=>{const n=m[1].replace(/\\'/g,"'"),u=UNID[n];return {id:'b'+i,n,k:+m[2],p:+m[3],c:+m[4],g:+m[5],src:'básico',...(u?{ug:u[0],un:u[1],unp:u[2]}:{})}});
// recetas y productos que NO deben colarse solos
pool.push({id:'mpr_x',lib:true,n:'Tostadas de aguacate y huevo',k:150,p:6,c:15,g:8,ug:260,un:'ración',unp:'raciones'});
pool.push({id:'o1',src:'off',n:'Arroz redondo · Marca',k:350,p:7,c:78,g:1});
const A=t=>TXE.analyze(t,pool,{pais:'es'});
const names=r=>r.items.map(i=>i.food?i.food.n:'?'+i.name);
let ok=0;const T=(n,f)=>{try{f();ok++;console.log('✓',n)}catch(e){console.log('✗',n,'\n   ',e.message);process.exitCode=1}};
const it=(r,re)=>r.items.find(i=>re.test(i.name));

T('caso obligatorio: 6 ingredientes y ninguno inventado',()=>{
  const r=A('Almorcé dos filetes de pollo con cebolla y 50 ml de nata, también arroz blanco que hice con 45 gr de arroz crudo, agua y sal');
  assert.strictEqual(r.items.length,6,JSON.stringify(r.items.map(i=>i.name)));
  const pollo=it(r,/pollo/),ceb=it(r,/cebolla/),nata=it(r,/nata/),arroz=it(r,/arroz/),agua=it(r,/agua/),sal=it(r,/^sal/);
  assert.deepStrictEqual([pollo.qty.n,pollo.qty.unit],[2,'filete']);assert.ok(pollo.food&&!/aguacate/i.test(pollo.food.n));
  assert.strictEqual(TXE.status(pollo).state,'review');assert.ok(TXE.status(pollo).labels.includes('peso'));
  assert.strictEqual(ceb.qty,null);assert.strictEqual(TXE.status(ceb).state,'pending');
  assert.deepStrictEqual([nata.qty.n,nata.qty.unit],[50,'ml']);assert.ok(nata.flags.includes('tipo'));
  assert.deepStrictEqual([arroz.qty.n,arroz.qty.unit,arroz.prep],[45,'g','crudo']);assert.strictEqual(arroz.food.n,'Arroz blanco (crudo)');
  assert.strictEqual(TXE.status(arroz).state,'ok');
  assert.strictEqual(r.items.filter(i=>/arroz/.test(i.name)).length,1);
  assert.strictEqual(TXE.status(agua).state,'optional');assert.strictEqual(TXE.status(sal).state,'optional');
  assert.ok(!names(r).some(n=>/aguacate|cocido/i.test(n)),names(r).join(' | '));
});
T('cantidades: cifras, palabras, decimales y fracciones',()=>{
  const q=t=>A(t).items[0].qty;
  assert.deepStrictEqual(q('150 g de pollo'),{n:150,unit:'g'});
  assert.deepStrictEqual(q('1,5 kg de patata'),{n:1500,unit:'g'});
  assert.deepStrictEqual(q('medio litro de leche'),{n:500,unit:'ml'});
  assert.deepStrictEqual(q('un cuarto de kilo de tomate'),{n:250,unit:'g'});
  assert.deepStrictEqual(q('treinta y cinco gramos de avena'),{n:35,unit:'g'});
  assert.deepStrictEqual(q('doscientos ml de zumo de naranja'),{n:200,unit:'ml'});
  assert.strictEqual(q('dos y medio huevos').n,2.5);
  assert.strictEqual(q('media docena de huevos').n,6);
  assert.strictEqual(q('45gr de arroz crudo').n,45);
  assert.strictEqual(q('1/2 aguacate').n,.5);
});
T('sin cantidad no se asignan 100 g',()=>{
  const r=A('manzana');const i=r.items[0];assert.strictEqual(i.qty,null);const s=TXE.status(i);assert.strictEqual(s.state,'pending');assert.strictEqual(s.g,null)});
T('huevos: unidad natural del alimento',()=>{
  const i=A('dos huevos').items[0];assert.strictEqual(i.food.n,'Huevo entero');const s=TXE.status(i);assert.strictEqual(s.g,120);assert.strictEqual(s.state,'ok')});
T('ingredientes repetidos se suman o se funden',()=>{
  const a=A('un huevo y otro huevo');assert.strictEqual(a.items.length,1);assert.strictEqual(a.items[0].qty.n,2);
  const b=A('arroz y arroz');assert.strictEqual(b.items.length,1)});
T('sinónimos y variantes regionales',()=>{
  assert.strictEqual(A('150 g de papa').items[0].food.n,'Patata (cruda)'.replace('(cruda)','(cocida)').length?A('150 g de patata').items[0].food.n:'');
  assert.strictEqual(A('una palta').items[0].food.n,'Aguacate');
  assert.strictEqual(A('un cambur').items[0].food.n,'Plátano');
  assert.ok(A('200 g de judías').items[0].flags.includes('regional'));
  assert.ok(/nata/i.test(A('50 ml de crema de leche').items[0].food.n));
});
T('errores ortográficos: se sugiere, nunca queda como seguro',()=>{
  const i=A('200 g de pechuga de polo').items[0];assert.ok(i.food&&/pollo/i.test(i.food.n),String(i.food&&i.food.n));assert.ok(i.flags.includes('fuzzy'));assert.strictEqual(TXE.status(i).state==='ok',false)});
T('alimentos que no existen quedan pendientes de identificar',()=>{
  const r=A('200 g de zumbaflux');assert.strictEqual(r.items.length,1);assert.strictEqual(r.items[0].food,null);assert.strictEqual(TXE.status(r.items[0]).state,'unmatched')});
T('una receta no sustituye a un ingrediente suelto',()=>{
  const i=A('un aguacate').items[0];assert.ok(!/tostada/i.test(i.food.n));
  const j=A('150 g de arroz redondo').items[0];assert.ok(!j.food||j.food.src!=='off')});
T('estado de preparación: crudo y cocido son entradas distintas solo si se dicen',()=>{
  assert.strictEqual(A('100 g de arroz blanco cocido').items[0].food.n,'Arroz blanco (cocido)');
  assert.strictEqual(A('50 g de arroz blanco crudo').items[0].food.n,'Arroz blanco (crudo)');
  const x=A('arroz blanco que hice con 45 g de arroz crudo');assert.strictEqual(x.items.length,1);assert.strictEqual(x.items[0].food.n,'Arroz blanco (crudo)')});
T('platos con «con» que existen se mantienen enteros',()=>{
  const r=A('un café con leche');assert.strictEqual(r.items.length,1);assert.strictEqual(r.items[0].food.n,'Café con leche')});
T('acciones y utensilios no son ingredientes',()=>{
  const r=A('Cené 200 g de pollo en la sartén y comí una manzana');assert.strictEqual(r.items.length,2,JSON.stringify(r.items.map(i=>i.name)))});
T('bebidas con variantes: sin lactosa, desnatada, vegetales',()=>{
  const n=t=>{const i=A(t).items;assert.strictEqual(i.length,1,t+' → '+JSON.stringify(names(A(t))));return i[0].food&&i[0].food.n};
  assert.strictEqual(n('café con leche sin lactosa'),'Café con leche sin lactosa');
  assert.strictEqual(n('un café con leche desnatada'),'Café con leche desnatada');
  assert.strictEqual(n('café con leche de avena'),'Café con leche de avena');
  assert.strictEqual(n('café con leche deslactosada'),'Café con leche sin lactosa');
  assert.strictEqual(n('un café solo'),'Café solo');
  assert.strictEqual(n('un espresso'),'Café solo');
  assert.strictEqual(n('un latte con leche de avena'),'Café latte con leche de avena');
  assert.strictEqual(n('un capuchino sin lactosa'),'Capuchino sin lactosa');
  assert.strictEqual(n('un colacao con leche'),'Cacao soluble con leche');
  assert.strictEqual(n('un descafeinado con leche'),'Descafeinado con leche');
  assert.strictEqual(n('yogur natural sin lactosa'),'Yogur natural sin lactosa');
  assert.strictEqual(n('un cortado sin lactosa'),'Cortado sin lactosa');
});
T('«sin azúcar» o «con hielo» no impiden reconocer la bebida',()=>{
  const r=A('un café con leche sin lactosa y sin azúcar');assert.strictEqual(r.items[0].food.n,'Café con leche sin lactosa');
  assert.strictEqual(A('un capuchino grande').items[0].food.n,'Capuchino')});
T('variante que no existe: se propone el alimento base, nunca como seguro',()=>{
  const i=A('200 g de tortilla de patatas sin cebolla').items[0];assert.ok(i.food&&/tortilla de patata/i.test(i.food.n),String(i.food&&i.food.n));
  assert.ok(i.flags.includes('variante'));assert.notStrictEqual(TXE.status(i).state,'ok')});
T('cada ingrediente cita lo escrito',()=>{
  const t='Desayuné 2 huevos y 40 g de avena';const r=A(t);r.items.forEach(i=>assert.ok(t.includes(i.raw)&&i.raw.length>2,i.raw))});
T('dictado sin comas',()=>{
  const r=A('dos huevos medio aguacate una rebanada de pan');assert.ok(r.items.length>=1)});
console.log(ok+' pruebas correctas');
