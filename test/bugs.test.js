'use strict';
// Знайдені дефекти оригінального коду gauss_js.
// Тести, що описують ПРАВИЛЬНУ поведінку, позначені it.skip (pending), бо
// вихідний код за умовою не змінюється. Поряд — тести, що фіксують поточну
// (помилкову) поведінку, щоб дефект був відтворюваним.
const fs = require('fs');
const sinon = require('sinon');
const { expect, gaussLib, buildMatrix } = require('./helpers');
const FakeMatrix = require('./fakes/FakeMatrix');

// 3x3 з нульовим ведучим елементом:
//       y +  z =  3
//   x + y +  z =  6
//   x + 2y + 3z = 14      =>  x = 3, y = -2, z = 5
const ZERO_PIVOT_3X3 = [
  [0, 1, 1, 3],
  [1, 1, 1, 6],
  [1, 2, 3, 14],
];

describe('Знайдені дефекти (bugs)', () => {
  afterEach(() => sinon.restore());

  describe('Bug 1: swap_with_nonzero_row використовує неоголошену змінну temp', () => {
    it('фіксує поточну поведінку: ReferenceError (тіло класу — strict mode)', () => {
      const m = buildMatrix([[0, 1, 1], [1, 1, 3]]);
      expect(() => m.swap_with_nonzero_row(0)).to.throw(ReferenceError, 'temp is not defined');
    });

    it('фіксує наслідок: gauss() падає на будь-якій системі з нульовим ведучим елементом', () => {
      expect(() => gaussLib.gauss(buildMatrix([[0, 1, 1], [1, 1, 3]]))).to.throw(ReferenceError);
    });

    // BUG: очікувана поведінка — переставити рядки і розв'язати систему (2, 1)
    it.skip('має розв\'язувати систему 2x2 з нульовим ведучим елементом', () => {
      expect(gaussLib.gauss(buildMatrix([[0, 1, 1], [1, 1, 3]]))).to.deep.equal([2, 1]);
    });
  });

  describe('Bug 2: swap_with_nonzero_row міняє з УСІМА нижніми ненульовими рядками', () => {
    // Навіть якби temp був оголошений, цикл не зупиняється після першої
    // перестановки: рядок i послідовно міняється з кожним рядком j > i, де m[j][i] != 0.
    // BUG: очікується, що рядок 0 поміняється з ПЕРШИМ підходящим (рядок 1).
    it.skip('має міняти рядок лише з першим нижнім рядком з ненульовим елементом', () => {
      const m = buildMatrix([[0, 1, 1, 1], [2, 0, 0, 2], [3, 0, 0, 3]]);
      m.swap_with_nonzero_row(0);
      expect(m.matrix[0]).to.deep.equal([2, 0, 0, 2]);
      expect(m.matrix[1]).to.deep.equal([0, 1, 1, 1]);
    });
  });

  describe('Bug 3: gauss_forward пропускає виключення стовпця після перестановки', () => {
    it('фіксує поточну поведінку (swap застаблено коректною реалізацією): відповідь (3, -5, 8) замість (3, -2, 5)', () => {
      const m = buildMatrix(ZERO_PIVOT_3X3);
      // Stub замінює баговий swap коректним (з FakeMatrix), щоб ізолювати Bug 3
      sinon.stub(m, 'swap_with_nonzero_row').callsFake(function (i) {
        FakeMatrix.prototype.swap_with_nonzero_row.call({ data: this.matrix, log: [], get_rows: () => 3 }, i);
      });
      const mullAdd = sinon.spy(m, 'mull_add');

      const result = gaussLib.gauss(m);

      // для стовпця 0 після swap не виконано жодного mull_add(i, 0, d)
      expect(mullAdd).to.not.have.been.calledWith(sinon.match.any, 0);
      // рядок 2 так і не очищено від x, тому отримуємо хибний розв'язок
      expect(result).to.deep.equal([3, -5, 8]);
    });

    it('те саме на FakeMatrix: відповідь неправильна', () => {
      const result = gaussLib.gauss(new FakeMatrix(ZERO_PIVOT_3X3));
      expect(result).to.deep.equal([3, -5, 8]);
    });

    // BUG: очікувана відповідь (3, -2, 5)
    it.skip('має розв\'язувати систему 3x3 з нульовим ведучим елементом', () => {
      const result = gaussLib.gauss(new FakeMatrix(ZERO_PIVOT_3X3));
      [3, -2, 5].forEach((v, i) => expect(result[i]).to.be.closeTo(v, 1e-9));
    });
  });

  describe('Bug 4: check_input перевіряє лише перший елемент кожного рядка', () => {
    // Внутрішній цикл іде до i_list[0].length — це довжина РЯДКА "2" (1 символ),
    // а не кількість стовпців.
    it('фіксує поточну поведінку: "1 abc 3" вважається коректним', () => {
      sinon.stub(fs, 'readFileSync').returns('2\n1 abc 3\n4 5 6\n');
      expect(gaussLib.check_input()).to.equal(true);
    });

    // BUG: нечисловий елемент має робити вхід некоректним
    it.skip('має відхиляти нечисловий елемент у будь-якому стовпці', () => {
      sinon.stub(fs, 'readFileSync').returns('2\n1 abc 3\n4 5 6\n');
      expect(gaussLib.check_input()).to.equal(false);
    });
  });

  describe('Bug 5: is_real / is_num приймають порожній рядок та одиночний "-"', () => {
    it('фіксує поточну поведінку', () => {
      expect(gaussLib.is_real('-')).to.equal(true);
      expect(gaussLib.is_real('')).to.equal(true);
      expect(gaussLib.is_num('')).to.equal(true);
    });

    // BUG: це не числа
    it.skip('має повертати false для "" та "-"', () => {
      expect(gaussLib.is_real('-')).to.equal(false);
      expect(gaussLib.is_real('')).to.equal(false);
      expect(gaussLib.is_num('')).to.equal(false);
    });
  });

  describe('Bug 6: write_in_file не очищує output.txt перед записом розв\'язку', () => {
    it('фіксує поточну поведінку: лише appendFileSync, без writeFileSync', () => {
      sinon.stub(fs, 'readFileSync').returns('1\n2 8\n');
      const write = sinon.stub(fs, 'writeFileSync');
      const append = sinon.stub(fs, 'appendFileSync');

      gaussLib.write_in_file([4]);
      gaussLib.write_in_file([4]);

      expect(write).to.not.have.been.called;
      expect(append).to.have.been.calledTwice; // при повторному запуску файл містить "4 4 "
    });

    // BUG: повторний запуск має перезаписувати файл, а не дописувати
    it.skip('має перезаписувати output.txt при кожному запуску', () => {
      sinon.stub(fs, 'readFileSync').returns('1\n2 8\n');
      const write = sinon.stub(fs, 'writeFileSync');
      sinon.stub(fs, 'appendFileSync');
      gaussLib.write_in_file([4]);
      expect(write).to.have.been.calledOnce;
    });
  });

  describe('Bug 7: check_input відхиляє коректний файл із закінченнями рядків CRLF', () => {
    // Файл ділиться лише по '\n', тому перший рядок — "2\r", і is_num повертає false.
    it('фіксує поточну поведінку: той самий вхід з LF коректний, а з CRLF — ні', () => {
      const read = sinon.stub(fs, 'readFileSync');
      read.returns('2\n1 1 3\n4 5 6\n');
      expect(gaussLib.check_input()).to.equal(true);
      read.returns('2\r\n1 1 3\r\n4 5 6\r\n');
      expect(gaussLib.check_input()).to.equal(false);
    });

    // BUG: закінчення рядків не мають впливати на результат перевірки
    it.skip('має приймати коректний файл із CRLF', () => {
      sinon.stub(fs, 'readFileSync').returns('2\r\n1 1 3\r\n4 5 6\r\n');
      expect(gaussLib.check_input()).to.equal(true);
    });
  });
});
