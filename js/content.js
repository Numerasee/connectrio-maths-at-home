/* Connectrio Maths at Home (parents' edition): all the words on the site.
   Keep it short. Each idea shows pictures from the board, then one question to ask.
   "act" is an activity from the full teacher build (site/data/activities). "show" picks its pictures.
   "examples" (optional) shows several numbers side by side; "ranges" says where New numbers picks each one. */
window.CX_PARENTS = {
  home: {
    title: 'Maths at Home',
    line: 'Pick a board from your wallet to see ideas to try with your child.'
  },
  ask: 'Ask your child',
  safety: [
    'Please follow the age guidance and safety warnings on your Connectrio packaging.',
    'The cubes contain magnets. Stay with your child while they play, and keep cubes away from very young children.',
    'Stop using any cube that is cracked or damaged. If you think a magnet has been swallowed, get medical help straight away.'
  ],
  privacy: 'This site collects no information about you or your child. No accounts, no tracking.',
  boards: [
    { id: 'ten-frames', name: 'Ten Frames', diagram: 'tenframes', colour: 'R',
      how: 'Ten frames help children see numbers instead of counting one by one. Each frame holds 10, in two rows of 5, so 7 looks like 5 and 2 more. The empty spaces show its number bond to 10: 7 and 3 make 10. Fill the top row first, left to right.',
      ideas: [
        { act: 'tf-01', title: 'Make a number', show: [0, 1], ask: 'How many cubes? Can you make the same number a different way?',
          sums: ['{eqFive}', '{eqAlt}'] },
        { act: 'tf-03', title: 'Number bonds to 10', show: [0, 1], sums: ['{a} + ? = 10', '{eq}'], ask: 'How many spaces are empty? Fill them with a new colour. Which two numbers make 10?' },
        { act: 'tf-06', title: 'Crossing ten', show: [0, 1], ask: 'Fill the first frame. How many are left over? So what is the answer?',
          sums: ['{a} + {b} = ?', '{a} + {b} = {sum}\n{eqBridge}\n{eqOver}'] },
        { act: 'tf-07', title: 'Numbers to thirty', show: [0], sums: ['{eq}', '{eq}'], ask: 'Count the full frames in tens: 10, 20… then count on. How many more?',
          examples: [{ n: 14 }, { n: 23 }], ranges: [[11, 19], [21, 29]] }
      ] },
    { id: 'part-part-whole', name: 'Part–Part–Whole', diagram: 'ppw', colour: 'Y',
      how: 'The two Part boxes show two parts of a number. The Whole box shows the total. Use it for number bonds, like 6 and 4 make 10, or for adding and taking away.',
      ideas: [
        { act: 'ppw-01', title: 'Split it up', show: [0, 1], ask: 'Can you split it a different way? What is the new calculation?',
          sums: ['? + ? = {whole}', '{a} + {b} = {whole}\n{famSwap}\n{eqTake}\n{famTake}'] },
        { act: 'ppw-04', title: 'Find the missing part', show: [0, 1, 2], sums: ['{eqQ}', '{eqTen}', '{eq}'], ask: 'Start at the part you know. How many more to make 10? Then how many more to the whole?' },
        { act: 'ppw-10', title: 'Each cube is 0.1', show: [1, 2], sums: ['{da} + {db} = ?', '{eq}\n{eqSub}'], ask: 'If one cube is 0.1, what are ten cubes worth?' },
        { act: 'ppw-11', title: 'Each cube is 10%', show: [0, 1], sums: ['{eqQ}', '{eq}\n{eqSub}'], ask: 'Ten cubes make 100%. What is the missing part?' }
      ] },
    { id: 'tens-units', name: 'Tens and Units', diagram: 'tu', colour: 'R',
      how: 'Red cubes are tens. Yellow cubes are units. Build the number, then write the digits in the boxes underneath.',
      ideas: [
        { act: 'tu-01', title: 'Build a number', show: [0], sums: ['{eq}'], challenge: ['Ask your child to build', '{n}'], ask: 'Build it first, then check. What is each red cube worth? And each yellow one?' },
        { act: 'tu-04', title: 'Swap ten units for a ten', show: [0, 1, 2], sums: ['{n} + {k} = ?', '10 units = 1 ten\n{eqBond}', '{eq}'],
          why: ['Why swap?', '10 units are the same as 1 ten. Each place can only show one digit, 0 to 9, so when there are 10 units, swap them for 1 ten. The number does not change. This is the exchange your child will use in written sums.'],
          ask: 'How many more units make 10? Add them, then swap the 10 units for one ten. Is it still the same number?' },
        { act: 'tu-07', title: 'Add and swap', show: [0, 1, 2, 3], sums: ['{a} + {b} = ?', '{ua} + {ub} = 10', '10 units = 1 ten', '{eq}\n{tensAdd}'], ask: 'Add the units first. Do they make 10? Swap them for a ten, then add the tens.' }
      ] },
    { id: 'hundreds-tens-units', name: 'Hundreds, Tens and Units', diagram: 'htu', colour: 'B',
      how: 'Blue cubes are hundreds, red are tens and yellow are units. Build the number, then write each digit in its box.',
      ideas: [
        { act: 'htu-01', title: 'Build a big number', show: [0], sums: ['{eq}'], challenge: ['Ask your child to build', '{n}'], ask: 'Build it first, then check. What is each colour worth?' },
        { act: 'htu-04', title: 'When a column is empty', show: [0, 1], sums: ['{eq}', '{eq2}'], ask: 'Why do we write 0 in the tens box?' },
        { act: 'htu-07', title: 'Swap a hundred for ten tens', show: [0, 1, 2], sums: ['{sumQ}', '', '{eq}'], ask: 'There are no tens. What could you swap?' }
      ] },
    { id: 'array-grid', name: 'Array Grid', diagram: 'array', colour: 'Y',
      how: 'Build cubes in equal rows, starting top left. Rows help children see times tables, sharing and fractions.',
      ideas: [
        { act: 'arr-01', title: 'Make equal rows', show: [0], sums: ['{eq}\n{add}'], ask: 'How many rows? How many in each row? How many altogether?' },
        { act: 'arr-04', title: 'Turn it around', show: [0, 1], sums: ['{eq1}', '{eq2}'], ask: 'Is the total still the same? Why?' },
        { act: 'arr-09', title: 'Fractions of a shape', show: [0], sums: ['{eq}'], ask: 'What fraction of the cubes are red?' },
        { act: 'arr-10', title: 'Fractions of 24', show: [0, 1], sums: ['{eqDiv}', '{eq}\n{eqMul}'], ask: 'Write the total after each row. Where does your ring end?' }
      ] },
    { id: 'build-draw-write', name: 'Build, Draw, Write', diagram: 'bdw', colour: 'B',
      how: 'Build it with cubes, draw it as circles, then write it with numbers. The same maths, three ways.',
      ideas: [
        { act: 'bdw-02', title: 'Add it up', show: [0], sums: ['{eq}'], ask: 'Can you draw it and write the number sentence?' },
        { act: 'bdw-04', title: 'Equal groups', show: [0], sums: ['{eq}\n{eqAdd}'], ask: 'How many groups? How many in each group?' },
        { act: 'bdw-06', title: 'Find a fraction', show: [0], sums: ['{eq}'], ask: 'How many equal groups? How many in one group?' }
      ] }
  ]
};
