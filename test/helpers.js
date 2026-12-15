'use strict';
// Спільні налаштування для всіх тестів: Chai + плагін Sinon-Chai
const chai = require('chai');
const sinonChai = require('sinon-chai');

chai.use(sinonChai);

const Matrix = require('../src/matrix.js');
const gaussLib = require('../src/gauss_functions.js');

/**
 * Створює справжній об'єкт Matrix (n x n+1) з двовимірного масиву.
 * @param {number[][]} rows розширена матриця СЛАР
 */
function buildMatrix(rows) {
  const m = new Matrix(rows.length);
  rows.forEach((row, i) => row.forEach((value, j) => m.set(i, j, value)));
  return m;
}

// Система 3x3 з відомим розв'язком (2, 3, -1):
//   2x +  y -  z =   8
//  -3x -  y + 2z = -11
//  -2x +  y + 2z =  -3
const SYSTEM_3X3 = [
  [2, 1, -1, 8],
  [-3, -1, 2, -11],
  [-2, 1, 2, -3],
];

// Вміст input.txt / golden.txt з оригінального репозиторію
const INPUT_TXT =
  '5\n3 6 9 15 18 15\n8 8 40 48 56 48\n7 35 49 56 63 49\n6 18 30 36 48 54\n5 15 30 35 45 45\n';
const GOLDEN_TXT = '4.5 0.25 1.25 -3.75 2.5';

module.exports = {
  expect: chai.expect,
  Matrix,
  gaussLib,
  buildMatrix,
  SYSTEM_3X3,
  INPUT_TXT,
  GOLDEN_TXT,
};
