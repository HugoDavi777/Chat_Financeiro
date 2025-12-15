import parse from '../src/lib/parseTransaction.js';

const samples = [
  'recebi salario de 2500,00',
  'comprei uma pizza de 47,00',
  'recebi 1000000000,00',
  'comprei carro por 1500000',
  'comprei smartphone por 1.234.567,89',
  'ganhei 12345678901234567890',
  'depositei 2.500,50',
];

for (const s of samples) {
  console.log('INPUT:', s);
  console.log(parse(s));
  console.log('------------------');
}
