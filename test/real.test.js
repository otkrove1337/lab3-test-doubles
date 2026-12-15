'use strict';
// Звичайні (без тестових дублів) модульні та інтеграційні тести
const path = require('path');
const sinon = require('sinon');
const { expect, Matrix, gaussLib, buildMatrix, SYSTEM_3X3 } = require('./helpers');

describe('Реальні тести (без дублів)', () => {
  afterEach(() => sinon.restore());

  describe('клас Matrix', () => {
    it('створює нульову матрицю розміру n x (n+1)', () => {
      const m = new Matrix(3);
      expect(m.get_rows()).to.equal(3);
      expect(m.get_cols()).to.equal(4);
      expect(m.matrix).to.deep.equal([
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]);
    });

    it('set/get записують і читають елемент', () => {
      const m = new Matrix(2);
      m.set(1, 2, 7.5);
      expect(m.get(1, 2)).to.equal(7.5);
    });

    it('mull_add додає до i-го рядка j-й рядок, помножений на d', () => {
      const m = buildMatrix([
        [1, 2, 3],
        [4, 5, 6],
      ]);
      m.mull_add(1, 0, -4);
      expect(m.matrix[1]).to.deep.equal([0, -3, -6]);
    });

    it('exists_wrong_row знаходить рядок (0 ... 0 | t), t != 0', () => {
      expect(buildMatrix([[1, 1, 2], [0, 0, 5]]).exists_wrong_row()).to.equal(true);
      expect(buildMatrix([[1, 1, 2], [0, 1, 5]]).exists_wrong_row()).to.equal(false);
    });

    it('exists_zero_row знаходить повністю нульовий рядок', () => {
      expect(buildMatrix([[1, 1, 2], [0, 0, 0]]).exists_zero_row()).to.equal(true);
      expect(buildMatrix([[1, 1, 2], [0, 0, 5]]).exists_zero_row()).to.equal(false);
    });
  });

  describe('is_real / is_num', () => {
    [['3', true], ['-3.25', true], ['0.5', true], ['.5', false], ['5.', false],
      ['1.2.3', false], ['abc', false], ['1e5', false]].forEach(([str, expected]) => {
      it(`is_real('${str}') === ${expected}`, () => {
        expect(gaussLib.is_real(str)).to.equal(expected);
      });
    });

    [['5', true], ['123', true], ['-5', false], ['1.5', false], ['x', false]].forEach(([str, expected]) => {
      it(`is_num('${str}') === ${expected}`, () => {
        expect(gaussLib.is_num(str)).to.equal(expected);
      });
    });
  });

  describe('cmp_lists', () => {
    it('вважає списки рівними з точністю до 5 знаків', () => {
      expect(gaussLib.cmp_lists([0.249999999, 1], ['0.25', '1'])).to.equal(true);
    });
    it('повертає false для різної довжини', () => {
      expect(gaussLib.cmp_lists([1, 2], [1])).to.equal(false);
    });
    it('повертає false для різних значень', () => {
      expect(gaussLib.cmp_lists([1, 2.0001], [1, 2])).to.equal(false);
    });
  });

  describe('gauss на справжній матриці', () => {
    it('розв\'язує систему 3x3: (2, 3, -1)', () => {
      const result = gaussLib.gauss(buildMatrix(SYSTEM_3X3));
      expect(result).to.have.lengthOf(3);
      [2, 3, -1].forEach((v, i) => expect(result[i]).to.be.closeTo(v, 1e-9));
    });

    it('повертає null для несумісної системи', () => {
      expect(gaussLib.gauss(buildMatrix([[1, 1, 2], [1, 1, 3]]))).to.equal(null);
    });

    it('повертає null для системи з безліччю розв\'язків', () => {
      expect(gaussLib.gauss(buildMatrix([[1, 1, 2], [2, 2, 4]]))).to.equal(null);
    });
  });

  describe('input.txt -> gauss -> golden.txt (справжні файли)', () => {
    const cwd = process.cwd();
    before(() => process.chdir(path.join(__dirname, 'fixtures')));
    after(() => process.chdir(cwd));

    it('check_input підтверджує коректність вхідного файлу', () => {
      expect(gaussLib.check_input()).to.equal(true);
    });

    it('розв\'язок збігається з golden (4.5 0.25 1.25 -3.75 2.5) до 5 знаків', () => {
      const m = gaussLib.read_input();
      const golden = gaussLib.read_golden();
      const result = gaussLib.gauss(m);
      expect(golden.map(parseFloat)).to.deep.equal([4.5, 0.25, 1.25, -3.75, 2.5]);
      expect(gaussLib.cmp_lists(result, golden)).to.equal(true);
      result.forEach((v, i) => expect(v.toFixed(5)).to.equal(parseFloat(golden[i]).toFixed(5)));
    });
  });
});
