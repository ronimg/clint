// Every film on the ballot, with an original emblem drawn in code.
// f = main colour, a = accent, b = background (set by the poster's palette).
const V = { f: 'var(--f)', a: 'var(--a)', b: 'var(--b)' };
const p = (d, c = 'f') => `<path d="${d}" fill="${V[c]}"/>`;
const c = (x, y, r, k = 'f') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${V[k]}"/>`;
const e = (x, y, rx, ry, k = 'f') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${V[k]}"/>`;
const r = (x, y, w, h, k = 'f', q = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${V[k]}"/>`;
const l = (d, w = 6, k = 'f') => `<path d="${d}" fill="none" stroke="${V[k]}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const g = (t, s) => `<g transform="${t}">${s}</g>`;
const star = (x, y, R, q, n, k) => p('M' + Array.from({ length: n * 2 }, (_, i) => {
  const a = Math.PI * i / n - Math.PI / 2, m = i % 2 ? q : R;
  return (x + m * Math.cos(a)).toFixed(1) + ' ' + (y + m * Math.sin(a)).toFixed(1);
}).join('L') + 'Z', k);
const hat = (x, y, s, k = 'f') => g(`translate(${x} ${y}) scale(${s})`,
  p('M-64-4Q-34 8 0 8T64-4Q44 18 0 18T-64-4ZM-32 4Q-30-36-14-34Q0-26 14-34Q30-36 32 4Q0 14-32 4Z', k));
const man = (x, y, s, k = 'f') => g(`translate(${x} ${y}) scale(${s})`,
  hat(0, -58, .5, k) + c(0, -46, 11, k) + p('M-10-36L10-36L34 22L6 18L0 24L-6 18L-34 22Z', k) + p('M-14 14L-4 14L-8 62L-22 62ZM14 14L4 14L8 62L22 62Z', k));
const car = (y, k = 'f', w = 'a') => p(`M10 ${y}L18 ${y - 20}L62 ${y - 26}L84 ${y - 50}L132 ${y - 50}L150 ${y - 26}L190 ${y - 24}L190 ${y}Z`, k) +
  p(`M74 ${y - 27}L90 ${y - 43}L106 ${y - 43}L106 ${y - 27}ZM112 ${y - 27}L112 ${y - 43}L128 ${y - 43}L139 ${y - 27}Z`, 'b') + c(50, y, 17, w) + c(152, y, 17, w) + c(50, y, 7, 'b') + c(152, y, 7, 'b');
const waves = (y, k = 'f') => l(`M0 ${y}q25-18 50 0t50 0t50 0t50 0`, 9, k);
const glasses = (y, k = 'f') => p(`M22 ${y}h68q2 48-32 48T22 ${y}ZM110 ${y}h68q-2 48-36 48T110 ${y}Z`, k) + l(`M88 ${y + 8}q12-10 24 0`, 6, k);

// id, title, year, director (null = Clint), role (null = he isn't the star), palette, emblem
const ROWS = [
['fistful','A Fistful of Dollars',1964,'Sergio Leone','Joe','ochre', c(100,80,62,'a')+[150,136,122].map(y=>e(66,y+12,38,10)+e(66,y+7,38,10,'b')+e(66,y+5,32,7)).join('')+e(140,162,38,10)+e(140,157,38,10,'b')+e(140,155,32,7)+hat(100,72,.95)],
['few-more','For a Few Dollars More',1965,'Sergio Leone','Monco','red', c(100,112,64)+c(100,112,52,'b')+r(92,30,16,22,'f',4)+l('M100 32C100 4 150 4 176 20',5,'a')+l('M100 112V74M100 112L128 126',7,'a')+[0,90,180,270].map(t=>g(`rotate(${t} 100 112)`,r(97,64,6,11))).join('')],
['gbu','The Good, the Bad and the Ugly',1966,'Sergio Leone','Blondie','sand', e(100,142,96,38,'a')+e(100,142,84,31,'b')+man(100,92,.85)+man(40,130,.75)+man(160,130,.75)],
['hang-em-high',"Hang 'Em High",1968,'Ted Post','Jed Cooper','blue', c(100,104,82,'a')+star(100,106,70,30,5,'f')+c(100,106,18,'b')],
['coogans-bluff',"Coogan's Bluff",1968,'Don Siegel','Walt Coogan','night', p('M0 200V120H24V90H50V130H64V60H72L80 34L88 60H96V126H112V84H140V112H156V70H184V110H200V200Z')+hat(140,60,.75,'a')+[34,76,122,166].map(x=>r(x,140,7,12,'b')+r(x,164,7,12,'b')).join('')],
['eagles','Where Eagles Dare',1968,'Brian G. Hutton','Lt. Schaffer','blue', p('M0 190L58 70L90 130L130 50L200 190Z')+p('M58 70L44 99L58 92L72 97ZM130 50L112 86L130 78L148 88Z','a')+l('M0 28L200 64',4,'a')+l('M80 43V62',5)+r(56,62,50,30,'a',5)+r(63,69,15,12,'b')+r(84,69,15,12,'b')],
['paint-wagon','Paint Your Wagon',1969,'Joshua Logan','Pardner','olive', c(100,104,80)+c(100,104,64,'b')+[0,30,60,90,120,150].map(t=>g(`rotate(${t} 100 104)`,r(96,34,8,140))).join('')+c(100,104,20,'a')],
['kellys-heroes',"Kelly's Heroes",1970,'Brian G. Hutton','Kelly','olive', [[62,146],[118,146],[34,176],[90,176],[146,176]].map(([x,y])=>p(`M${x-22} ${y}L${x-14} ${y-24}H${x+14}L${x+22} ${y}Z`,'a')).join('')+p('M36 96Q36 34 100 34T164 96Q178 98 180 106H20Q22 98 36 96Z')],
['sister-sara','Two Mules for Sister Sara',1970,'Don Siegel','Hogan','ochre', c(100,48,30,'a')+c(100,48,22,'b')+r(86,44,28,150,'f',14)+l('M90 130H52V88M110 112H150V72',22)],
['beguiled','The Beguiled',1971,'Don Siegel','John McBurney','night', p('M84 100H116L122 184H78Z')+p('M22 104Q30 26 100 26T178 104Q100 124 22 104Z','a')+[[70,62,9],[112,50,11],[140,82,8],[92,88,7]].map(a=>c(...a,'b')).join('')+p('M150 146h10l3 38h-16ZM130 148Q134 120 155 120T180 148Z')],
['misty','Play Misty for Me',1971,null,'Dave Garver','night', c(100,104,80)+[66,54,42].map(x=>`<circle cx="100" cy="104" r="${x}" fill="none" stroke="var(--b)" stroke-width="2"/>`).join('')+c(100,104,28,'a')+c(100,104,5,'b')+l('M184 20L176 76L132 96',7,'a')],
['dirty-harry','Dirty Harry',1971,'Don Siegel','Harry Callahan','red', star(100,104,86,50,7,'f')+c(100,106,38,'a')+c(100,106,30)+c(118,94,9,'a')+l('M118 94L134 82M118 94L122 74M118 94L104 86M118 94L108 108M118 94L132 102',3,'a')],
['joe-kidd','Joe Kidd',1972,'John Sturges','Joe Kidd','sand', p('M0 184H200V174H0Z')+c(100,92,54)+c(100,92,42,'a')+c(100,92,9)+p('M82 40L74 10H126L118 40Z')+p('M46 134H154L176 176H24Z')+l('M70 140L60 172M100 140V172M130 140L140 172',5,'b')],
['high-plains','High Plains Drifter',1973,null,'The Stranger','ochre', p('M0 180V112H42V92H84V120H96V74H146V110H200V180Z','a')+[16,60,112,166].map(x=>r(x,142,16,38,'b')).join('')+r(0,176,200,24)+man(100,130,.9)],
['breezy','Breezy',1973,null,null,'sand', [0,45,90,135,180,225,270,315].map(t=>g(`rotate(${t} 100 78)`,e(100,40,15,28,'a'))).join('')+c(100,78,20)+l('M100 100Q92 150 104 192',7)+e(128,150,24,9)],
['magnum-force','Magnum Force',1973,'Ted Post','Harry Callahan','blue', p('M24 116Q20 24 100 24T176 116L170 166H132L122 122H24Z')+p('M24 88H128L122 122H24Z','a')+l('M36 98L62 98',5,'b')],
['thunderbolt','Thunderbolt and Lightfoot',1974,'Michael Cimino','Thunderbolt','blue', c(100,100,80,'a')+p('M122 8L48 112H92L72 194L154 82H108Z')],
['eiger','The Eiger Sanction',1975,null,'Jonathan Hemlock','blue', p('M0 194L96 10L128 74L200 194Z')+p('M96 10L70 60L92 52L104 70L118 54Z','a')+l('M96 62V126',3,'a')+c(96,126,7,'a')+l('M96 132L98 150L88 162M98 150L108 162M96 138L84 130M96 138L108 128',5,'a')],
['josey-wales','The Outlaw Josey Wales',1976,null,'Josey Wales','sand', c(100,110,74,'a')+hat(100,74,1.3)+p('M70 98Q100 108 130 98L132 128Q124 176 100 190Q76 176 68 128Z')+l('M82 118H94M106 118H118',5,'b')+l('M120 104L128 130',3,'b')],
['enforcer','The Enforcer',1976,'James Fargo','Harry Callahan','ochre', r(48,20,14,160,'a')+r(138,20,14,160,'a')+l('M0 70Q30 110 55 24Q100 200 145 24Q170 110 200 70',5,'a')+r(0,134,200,12)+[20,34,76,90,104,118,166,180].map(x=>r(x,110,3,26)).join('')+waves(182)],
['gauntlet','The Gauntlet',1977,null,'Ben Shockley','sand', r(12,58,176,92,'f',12)+[24,60,96,132].map(x=>r(x,72,28,26,'b',3)).join('')+c(54,152,17,'a')+c(148,152,17,'a')+[[46,116],[78,108],[92,128],[118,112],[140,124],[164,110],[172,80],[28,128],[110,84]].map(([x,y])=>c(x,y,5,'a')).join('')],
['every-which-way','Every Which Way but Loose',1978,'James Fargo','Philo Beddoe','ochre', c(100,96,72,'a')+c(28,96,16,'a')+c(172,96,16,'a')+e(76,82,22,20)+e(124,82,22,20)+c(78,84,7,'b')+c(122,84,7,'b')+e(100,126,44,32)+l('M74 130Q100 148 126 130',6,'b')],
['alcatraz','Escape from Alcatraz',1979,'Don Siegel','Frank Morris','night', [24,62,138,176].map(x=>r(x-5,0,10,200)).join('')+e(100,54,25,38,'a')+p('M94 86H106L111 188Q100 200 89 188Z','a')],
['bronco-billy','Bronco Billy',1980,null,'Bronco Billy McCoy','red', p('M100 34L190 104H10Z')+p('M100 34L78 104H46ZM100 34L122 104H154Z','a')+r(22,104,156,76)+p('M78 180Q80 124 100 116Q120 124 122 180Z','b')+l('M100 34V10',4)+p('M100 8L128 17L100 26Z','a')],
['any-which-way','Any Which Way You Can',1980,'Buddy Van Horn','Philo Beddoe','olive', p('M52 24Q30 130 120 170Q160 184 178 166Q96 142 76 26Z','a')+p('M86 20Q90 120 186 140L192 122Q126 104 116 18Z','a')+r(50,12,68,16,'f',5)],
['firefox','Firefox',1982,null,'Mitchell Gant','red', p('M100 6L114 76L188 142V156L118 140L128 184L100 174L72 184L82 140L12 156V142L86 76Z')+p('M100 30L106 70H94Z','a')+c(92,176,6,'a')+c(108,176,6,'a')],
['honkytonk','Honkytonk Man',1982,null,'Red Stovall','sand', g('rotate(28 100 100)',c(100,146,44)+c(100,92,32)+r(93,0,14,110,'a')+c(100,120,17,'b')+r(82,156,36,7,'a')+r(86,-12,28,26))],
['sudden-impact','Sudden Impact',1983,null,'Harry Callahan','night', p('M36 82H142L132 176H46Z')+l('M140 100H160Q176 100 172 122T138 146',10)+e(89,82,53,12,'a')+l('M66 60Q54 44 66 30T66 4M100 60Q88 44 100 30T100 4',6)],
['tightrope','Tightrope',1984,'Richard Tuggle','Wes Block','night', [[58,124],[142,124]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="38" fill="none" stroke="var(--f)" stroke-width="13"/>`).join('')+l('M62 78Q100 36 138 78',8,'a')+r(46,72,24,22,'a',4)+r(130,72,24,22,'a',4)],
['city-heat','City Heat',1984,'Richard Benjamin','Lt. Speer','red', c(100,90,70,'a')+p('M14 128Q50 112 100 112T186 128Q150 154 100 154T14 128Z')+p('M50 124Q48 50 78 48Q100 64 122 48Q152 50 150 124Q100 136 50 124Z')+p('M49 100Q100 116 151 100V120Q100 134 49 120Z','b')],
['pale-rider','Pale Rider',1985,null,'Preacher','blue', p('M46 178C0 110 16 18 100 18S200 110 154 178H122C158 114 146 54 100 54S42 114 78 178Z')+[[36,128],[36,90],[60,52],[140,52],[164,90],[164,128]].map(([x,y])=>c(x,y,5,'b')).join('')],
['heartbreak','Heartbreak Ridge',1986,null,'Tom Highway','olive', l('M60 0Q80 50 96 62M150 0Q126 40 108 62',4)+g('rotate(-14 80 116)',r(48,64,62,112,'f',28)+c(79,80,5,'b')+[104,118,132].map(y=>r(60,y,38,5,'b')).join(''))+g('rotate(16 126 120)',r(98,68,62,112,'a',28)+c(129,84,5,'b')+[108,122,136].map(y=>r(110,y,38,5,'b')).join(''))],
['dead-pool','The Dead Pool',1988,'Buddy Van Horn','Harry Callahan','ochre', g('translate(30 74) scale(.7)',car(120))+l('M84 128L92 48',4)+l('M74 42Q92 26 110 42M62 30Q92 4 122 30',5,'a')],
['bird','Bird',1988,null,null,'night', p('M128 18L160 10L166 24L142 34L112 142Q100 186 62 180Q24 172 30 122L18 104L74 108L62 122Q58 146 72 148Q82 148 86 132Z','a')+[[118,62],[110,88],[102,112]].map(([x,y])=>c(x,y,8)).join('')],
['pink-cadillac','Pink Cadillac',1989,'Buddy Van Horn','Tommy Nowak','pink', p('M6 128L14 98L70 94L92 70H98L104 94L150 92L196 66L190 128Z','a')+r(6,112,186,5,'f')+c(48,130,18)+c(152,130,18)+c(48,130,8,'b')+c(152,130,8,'b')+c(188,88,5)],
['white-hunter','White Hunter Black Heart',1990,null,'John Wilson','olive', p('M66 44Q10 24 8 84Q10 128 54 120ZM134 44Q190 24 192 84Q190 128 146 120Z')+p('M62 42Q100 18 138 42Q152 92 122 120Q120 160 128 184Q104 200 90 176Q82 150 78 120Q48 92 62 42Z')+p('M74 122Q60 148 34 146Q58 164 84 138ZM126 122Q140 148 166 146Q142 164 118 138Z','a')+c(80,82,5,'b')+c(120,82,5,'b')],
['rookie','The Rookie',1990,null,'Nick Pulovski','red', g('rotate(-16 100 120)',r(28,106,136,28,'f',12)+r(62,106,14,28,'a')+r(160,106,16,28,'a',7))+l('M172 72Q152 52 170 34T160 2',6)],
['unforgiven','Unforgiven',1992,null,'William Munny','ochre', c(128,122,52,'a')+r(0,156,200,44)+l('M52 160Q56 110 50 64M53 112L22 78M53 100L84 62M50 70L36 34M51 76L66 30M34 92L16 94M72 78L92 76',6)+p('M122 156V134L142 118L162 134V156Z')+man(100,142,.32)],
['line-of-fire','In the Line of Fire',1993,'Wolfgang Petersen','Frank Horrigan','blue', glasses(56)+l('M172 58Q196 66 186 88q-14 8 0 16q14 8 0 16q-14 8 0 16q14 8 0 16q-14 10-2 32',5,'a')+p('M36 64L60 64L44 88Z','a')],
['perfect-world','A Perfect World',1993,null,'Red Garnett','olive', p('M100 14Q172 14 172 96Q172 176 100 190Q28 176 28 96Q28 14 100 14Z')+e(72,86,15,23,'b')+e(128,86,15,23,'b')+l('M70 138Q100 164 130 138',7,'b')+l('M28 96L4 88M172 96L196 88',4,'a')],
['bridges','The Bridges of Madison County',1995,null,'Robert Kincaid','red', p('M14 82L100 26L186 82V94H14Z')+r(26,92,148,72)+p('M62 164V122Q62 90 100 90T138 122V164Z','b')+[36,48,150,162].map(x=>r(x,98,3,62,'b')).join('')+waves(184,'a')],
['midnight','Midnight in the Garden of Good and Evil',1997,null,null,'olive', c(152,38,22,'a')+c(100,52,15)+p('M88 68H112L126 156H74Z')+l('M92 76L52 82L44 66M108 76L148 82L156 66',8)+p('M22 58H66Q60 74 44 74T22 58ZM134 58H178Q172 74 156 74T134 58Z')+r(62,156,76,34)],
['absolute-power','Absolute Power',1997,null,'Luther Whitney','night', r(48,10,104,180,'a',46)+c(100,78,27,'b')+p('M88 94H112L126 152H74Z','b')+e(100,78,16,8)+c(100,78,5,'b')],
['true-crime','True Crime',1999,null,'Steve Everett','sand', c(100,102,82)+c(100,102,68,'b')+Array.from({length:12},(_,i)=>g(`rotate(${i*30} 100 102)`,r(97,40,6,12))).join('')+l('M100 102V52',9,'a')+l('M100 102L94 66',9)+c(100,102,8)],
['space-cowboys','Space Cowboys',2000,null,'Frank Corvin','night', c(100,122,66)+r(52,92,96,58,'a',28)+l('M68 108Q74 100 88 100',5,'b')+hat(100,58,1.1,'a')+c(20,30,4)+c(178,22,5)+c(184,150,3)+c(14,160,4)],
['blood-work','Blood Work',2002,null,'Terry McCaleb','night', p('M100 182C-40 92 40 0 100 56C160 0 240 92 100 182Z','a')+l('M8 104H64L78 72L98 142L114 86L124 104H192',7)],
['mystic-river','Mystic River',2003,null,null,'blue', r(28,84,144,92,'f',6)+[46,68,90,112,134].map(x=>r(x,96,11,68,'b',5)).join('')+c(132,46,26,'a')+l('M112 32Q132 46 120 68M150 28Q134 46 148 66',3,'b')],
['million-dollar','Million Dollar Baby',2004,null,'Frankie Dunn','night', g('rotate(12 100 100)',p('M56 138Q34 92 44 54Q60 12 112 14Q166 20 164 78Q162 116 144 138Z','a')+l('M60 104Q24 98 34 66Q44 44 68 54Q92 66 112 62',22,'b')+l('M60 104Q24 98 34 66Q44 44 68 54Q92 66 112 62',14,'a')+r(54,144,92,42,'f',5)+l('M84 154L112 176M112 154L84 176',4,'b'))],
['flags','Flags of Our Fathers',2006,null,null,'sand', p('M0 194L70 146H130L200 194Z')+l('M58 160L140 18',7)+p('M140 18Q160 34 196 22L172 74Q146 80 118 58Z','a')+[[62,142],[80,138],[98,142]].map(([x,y])=>c(x,y-18,8)+l(`M${x} ${y-8}L${x+4} ${y+16}M${x} ${y-4}L${x+16} ${y-24}`,8)).join('')],
['iwo-jima','Letters from Iwo Jima',2006,null,null,'sand', r(18,46,164,114)+l('M20 48L100 112L180 48',5,'b')+c(100,108,27,'a')],
['changeling','Changeling',2008,null,null,'blue', c(62,64,24)+p('M34 180V120Q34 96 62 96T90 120V180Z')+p('M36 56Q40 30 64 32T88 56L100 60H36Z','a')+`<g fill="none" stroke="var(--f)" stroke-width="4" stroke-dasharray="8 8"><circle cx="140" cy="64" r="24"/><path d="M112 180V120Q112 96 140 96T168 120V180Z"/></g>`],
['gran-torino','Gran Torino',2008,null,'Walt Kowalski','olive', p('M32 86L52 44H148L168 86Z')+p('M60 78L70 54H130L140 78Z','b')+r(12,84,176,62,'f',8)+r(56,98,88,28,'b',3)+[64,76,88,100,112,124].map(x=>r(x,98,3,28)).join('')+[24,42,158,176].map(x=>c(x,112,9,'a')).join('')+r(8,146,184,11,'a',4)+r(24,157,30,24)+r(146,157,30,24)],
['invictus','Invictus',2009,null,null,'olive', g('rotate(-30 100 100)',e(100,100,88,54)+l('M100 47V153',5,'b')+l('M62 100H138',5,'a')+l('M76 90V110M92 90V110M108 90V110M124 90V110',5,'a'))],
['hereafter','Hereafter',2010,null,null,'blue', p('M0 194V134Q20 20 120 24Q186 32 180 90Q164 60 134 72Q104 90 126 128Q150 160 200 150V194Z')+l('M28 156Q36 60 112 50M66 170Q62 104 100 84',5,'b')+c(168,122,8,'a')],
['j-edgar','J. Edgar',2011,null,null,'night', r(44,10,112,180)+[20,76,132].map(y=>r(54,y,92,48,'b')+r(84,y+28,32,8,'a',3)+r(78,y+8,44,12)).join('')],
['curve','Trouble with the Curve',2012,'Robert Lorenz','Gus Lobel','sand', l('M8 182Q20 70 100 60',5,'a')+l('M34 188Q44 110 96 96',4,'a')+c(132,78,54)+l('M100 38Q124 76 104 120M164 36Q142 78 162 120',4,'b')],
['jersey-boys','Jersey Boys',2014,null,null,'red', [28,76,124,172].map((x,i)=>c(x,54+i%2*14,16,i==0?'a':'f')+r(x-4,70+i%2*14,8,116,i==0?'a':'f')+r(x-18,180,36,9,i==0?'a':'f',4)+l(`M${x-13} ${54+i%2*14}h26`,3,'b')).join('')],
['american-sniper','American Sniper',2014,null,null,'sand', p('M28 112Q26 34 104 34Q176 36 174 104L186 122H140L128 142H66Q32 138 28 112Z')+l('M52 126Q60 182 104 176Q128 170 130 140',6,'a')+star(98,86,26,11,5,'a')],
['sully','Sully',2016,null,null,'blue', p('M8 104L40 108Q110 92 176 100Q196 106 190 116Q176 128 60 128Q30 126 8 104ZM8 104L2 66H18L42 106Z')+p('M84 114L50 156H72L124 116Z','a')+[80,96,112,128,144].map(x=>c(x,107,3,'b')).join('')+waves(158)+waves(180,'a')],
['paris-1517','The 15:17 to Paris',2018,null,null,'red', p('M0 72H112Q164 76 192 136V148H0Z')+p('M118 84Q146 90 164 114H118Z','a')+[10,44,78].map(x=>r(x,86,24,22,'b',3)).join('')+r(0,124,184,6,'a')+r(0,160,200,6)],
['mule','The Mule',2018,null,'Earl Stone','olive', p('M8 142V104H100V70H142L164 104L192 110V142Z')+p('M110 80H137L151 104H110Z','b')+c(46,144,18,'a')+c(156,144,18,'a')+[28,54,80].map(x=>l(`M${x} 104V74`,4)+star(x,62,18,7,6,'a')).join('')],
['richard-jewell','Richard Jewell',2019,null,null,'ochre', l('M76 40Q76 14 100 14T124 40',8)+p('M42 74Q42 34 100 34T158 74V184H42Z')+r(58,112,84,54,'a',8)+r(58,126,84,5,'b')+l('M62 76H138',5,'b')+r(92,72,9,20,'a')],
['cry-macho','Cry Macho',2021,null,'Mike Milo','red', p('M50 90Q36 40 72 34Q100 36 104 78Q130 104 156 62Q196 40 186 98Q182 156 118 160Q58 154 50 90Z')+p('M50 42Q40 18 58 24Q62 6 74 20Q90 8 88 34Q70 26 50 42ZM42 66L22 76L46 82ZM52 88Q46 112 60 112T64 88Z','a')+c(66,58,5,'b')+l('M108 160V188H94M130 158V188H116',5,'a')],
['juror-2','Juror #2',2024,null,null,'sand', Array.from({length:12},(_,i)=>{const x=12+(i%4)*48,y=16+Math.floor(i/4)*60,k=i==1?'a':'f';return r(x,y,28,26,k,5)+r(x-3,y+29,34,8,k,2)+r(x,y+37,5,12,k)+r(x+23,y+37,5,12,k)}).join('')],
];
export const FILMS = ROWS.map(([id, title, year, director, role, palette, art]) => ({ id, title, year, director, role, palette, art }));
export const byId = Object.fromEntries(FILMS.map(f => [f.id, f]));
export const LISTS = { acting: FILMS.filter(f => f.role), directing: FILMS.filter(f => !f.director) };
export const cowboy = `<svg viewBox="0 0 240 330" aria-hidden="true"><g fill="var(--f)">
<path d="M4 58Q60 78 120 78T236 58Q206 96 120 96T4 58Z"/><path d="M66 78Q70 18 92 14Q120 30 148 14Q170 18 174 78Q120 92 66 78Z"/>
<path d="M88 88H152L148 116Q138 134 120 136Q102 134 92 116Z"/><path d="M92 122Q120 142 148 122Q182 134 196 164L222 250Q176 246 158 236L120 262L82 236Q64 246 18 250L44 164Q58 134 92 122Z"/>
<path d="M78 232L118 240L104 330H60ZM162 232L122 240L136 330H180Z"/></g>
<path d="M137 117L170 110" stroke="var(--f)" stroke-width="6"/><circle cx="172" cy="109.500" r="4" fill="#c5301b"/>
<path d="M40 214L78 202L120 226L162 202L200 214" fill="none" stroke="#e5a12c" stroke-width="5"/><path d="M36 228L80 215L120 240L160 215L204 228" fill="none" stroke="#c5301b" stroke-width="5"/></svg>`;
export const squint = `<svg viewBox="0 0 400 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<rect width="400" height="150" fill="var(--b)"/><path d="M0 0H400V34Q200 62 0 34Z" fill="var(--f)"/>
<path d="M40 62Q100 44 172 74L170 84Q100 60 38 74ZM360 62Q300 44 228 74L230 84Q300 60 362 74Z" fill="var(--f)"/>
<path d="M56 92Q110 74 164 96Q110 106 56 92ZM344 92Q290 74 236 96Q290 106 344 92Z" fill="var(--f)"/>
<circle cx="116" cy="91" r="6" fill="var(--a)"/><circle cx="284" cy="91" r="6" fill="var(--a)"/>
<path d="M52 108Q110 120 158 108M348 108Q290 120 242 108M34 84L14 76M34 94L12 96M366 84L386 76M366 94L388 96M188 84L184 134M212 84L216 134" fill="none" stroke="var(--f)" stroke-width="3"/></svg>`;
