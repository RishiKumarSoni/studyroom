// Each row contains a prompt, the correct choice, three distractors and a solution.
export const books = {
  Mathematics: [
    ['jemh101','Real Numbers','Use prime factors to find the HCF and LCM. For the HCF take the smaller shared powers, and for the LCM take the largest powers.',[
      ['What is the HCF of 36 and 60?','12','6','18','24','36 = 2² × 3² and 60 = 2² × 3 × 5. The common part is 2² × 3.'],
      ['Two bells ring every 12 and 18 minutes. They ring together now. When will they next ring together?','36 minutes','6 minutes','24 minutes','72 minutes','The smallest shared multiple is 2² × 3² = 36.'],
      ['Which number is irrational?','√18','√25','0.125','22/7','√18 = 3√2. Multiplying √2 by a nonzero rational number keeps it irrational.'],
      ['Two positive integers have HCF 4 and LCM 60. One integer is 12. What is the other?','20','15','24','48','Their product is HCF × LCM, so the other number is 240 ÷ 12 = 20.']
    ]],
    ['jemh102','Polynomials','A zero makes the polynomial equal to zero. On a graph, look for the x-coordinates where the curve meets the x-axis.',[
      ['Which value is a zero of 3x − 12?','4','−4','3','12','Set 3x − 12 = 0 and divide 12 by 3.'],
      ['What is the sum of the zeros of 2x² − 8x + 3?','4','−4','1.5','8','For ax² + bx + c, the sum is −b/a = 8/2.'],
      ['Which polynomial has zeros 2 and −3?','x² + x − 6','x² − x − 6','x² + x + 6','x² − 5x + 6','Expand (x − 2)(x + 3).'],
      ['A parabola touches the x-axis only at (5, 0). How many distinct real zeros does it have?','1','0','2','5','Only x = 5 gives a point on the x-axis.']
    ]],
    ['jemh104','Quadratic Equations','Write the equation as ax² + bx + c = 0. The sign of b² − 4ac tells you how many real roots to expect.',[
      ['Solve x² − 7x + 12 = 0.','3 and 4','−3 and −4','2 and 6','−2 and 6','Factor as (x − 3)(x − 4) = 0.'],
      ['What is the discriminant of x² + 6x + 9 = 0?','0','36','72','9','6² − 4 × 1 × 9 = 0. The root −3 is repeated.'],
      ['How many real solutions does x² + 4 = 0 have?','None','One','Two','Four','A real square cannot equal −4.'],
      ['A rectangle has area 48 cm². Its length is 2 cm greater than its width. Find its width.','6 cm','8 cm','4 cm','12 cm','w(w + 2) = 48 gives (w − 6)(w + 8) = 0. Width must be positive.']
    ]],
    ['jemh105','Arithmetic Progressions','Each step adds the same difference d. Starting at a, the nth term is a + (n − 1)d.',[
      ['Find the next term in 21, 17, 13, …','9','8','10','11','Subtract 4 from 13.'],
      ['Find the 10th term of 5, 8, 11, …','32','35','30','29','There are nine steps of 3 from the first term.'],
      ['Which term of 4, 9, 14, … equals 49?','10th','9th','11th','12th','49 − 4 = 45, which is nine steps of 5. Start counting at term 1.'],
      ['What is the sum of the first 20 positive even numbers?','420','400','210','440','Average the first and last terms, (2 + 40)/2 = 21, then multiply by 20.']
    ]]
  ],
  Science: [
    ['jesc101','Chemical Reactions and Equations','A balanced equation has equal counts of each type of atom on both sides. Change coefficients while keeping chemical formulas intact.',[
      ['Which coefficients balance H₂ + O₂ → H₂O in the smallest whole numbers?','2, 1, 2','1, 1, 1','1, 2, 1','2, 2, 1','Two water molecules contain four H atoms and two O atoms.'],
      ['CaCO₃ breaks down on heating into CaO and CO₂. What type of reaction is this?','Decomposition','Combination','Displacement','Neutralisation','One compound splits into simpler products when heated.'],
      ['In CuO + H₂ → Cu + H₂O, which substance loses oxygen?','CuO','H₂','Cu','H₂O','Copper oxide loses oxygen to become copper. This is reduction.'],
      ['Why does an iron nail get a reddish-brown coating in copper sulphate solution?','Iron displaces copper','Copper displaces iron','Water evaporates','Iron melts','Iron is more reactive than copper, so copper deposits on the nail.']
    ]],
    ['jesc102','Acids, Bases and Salts','At room temperature, an aqueous solution below pH 7 is acidic. Above pH 7 it is basic. Each pH unit represents a factor of ten in hydrogen ion activity.',[
      ['Which solution is most acidic?','pH 2','pH 5','pH 7','pH 11','The lowest pH indicates the most acidic solution.'],
      ['What happens to red litmus in a basic solution?','It turns blue','It turns green','It stays red','It turns yellow','Bases turn red litmus blue.'],
      ['Which gas forms when a dilute acid reacts with a carbonate?','Carbon dioxide','Hydrogen','Oxygen','Nitrogen','An acid and a carbonate yield a salt, water and carbon dioxide.'],
      ['Which salt forms when hydrochloric acid neutralises sodium hydroxide?','NaCl','Na₂CO₃','KCl','Na₂SO₄','HCl + NaOH → NaCl + H₂O.']
    ]],
    ['jesc105','Life Processes','Follow how organisms obtain nutrients, release energy, transport materials and remove waste. Link each structure to its function.',[
      ['Which plant tissue carries water from roots towards leaves?','Xylem','Phloem','Epidermis','Cork','Xylem conducts water and dissolved minerals. Phloem transports food.'],
      ['How do villi help the small intestine absorb nutrients?','Increase surface area','Produce bile','Store food','Grind food','Finger-like projections give nutrients more surface through which to enter the body.'],
      ['Where does oxygen mainly pass into blood in human lungs?','Alveoli','Trachea','Diaphragm','Larynx','Thin alveolar walls allow oxygen to diffuse into surrounding capillaries.'],
      ['What is the functional unit of a kidney?','Nephron','Neuron','Villus','Stoma','Nephrons filter blood and selectively reabsorb useful substances.']
    ]],
    ['jesc111','Electricity','For an ohmic conductor at constant temperature, V = IR. Electrical power equals voltage multiplied by current.',[
      ['A 6 Ω resistor is connected across 12 V. What current flows?','2 A','0.5 A','6 A','72 A','I = V/R = 12/6 = 2 A.'],
      ['Find the equivalent resistance of 3 Ω and 5 Ω connected in series.','8 Ω','2 Ω','15 Ω','1.875 Ω','Series resistances add directly.'],
      ['Two identical 8 Ω resistors are connected in parallel. Find their combined resistance.','4 Ω','8 Ω','16 Ω','64 Ω','1/R = 1/8 + 1/8 = 1/4.'],
      ['A lamp draws 0.5 A at 12 V. How much power does it use?','6 W','24 W','12 W','0.5 W','P = VI = 12 × 0.5 = 6 W.']
    ]]
  ]
}

export function practice([,topic,,rows]) {
  return rows.map(([question,correct,b,c,d,explanation])=>{
    const options=[correct,b,c,d]
    for(let i=3;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[options[i],options[j]]=[options[j],options[i]]
    }
    return {topic,question,options,answer:options.indexOf(correct),explanation}
  })
}
