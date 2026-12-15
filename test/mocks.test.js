'use strict';
// MOCK — дубль із заздалегідь заданими ОЧІКУВАННЯМИ (скільки разів і з якими
// аргументами буде викликано метод). Перевірка робиться через mock.verify().
const sinon = require('sinon');
const { expect, Matrix, gaussLib, buildMatrix, SYSTEM_3X3, INPUT_TXT } = require('./helpers');

// оригінальний метод зберігаємо ДО створення моків, щоб expectation могла
// виконати справжню логіку (call-through) без рекурсії в саму себе
const ORIGINAL_MULL_ADD = Matrix.prototype.mull_add;
const realMullAdd = function (...args) {
  return ORIGINAL_MULL_ADD.apply(this, args);
};

describe('Mock: очікування на методи Matrix', () => {
  afterEach(() => sinon.restore());

  describe('gauss_forward() для системи 3x3', () => {
    it('викликає mull_add рівно 3 рази з очікуваними коефіцієнтами', () => {
      const m = buildMatrix(SYSTEM_3X3);
      const mock = sinon.mock(m);
      mock.expects('mull_add').once().withExactArgs(1, 0, 1.5).callsFake(realMullAdd);
      mock.expects('mull_add').once().withExactArgs(2, 0, 1).callsFake(realMullAdd);
      mock.expects('mull_add').once().withExactArgs(2, 1, -4).callsFake(realMullAdd);
      mock.expects('swap_with_nonzero_row').never();

      gaussLib.gauss_forward(m);

      mock.verify();
      expect(m.matrix).to.deep.equal([
        [2, 1, -1, 8],
        [0, 0.5, 0.5, 1],
        [0, 0, -1, 1],
      ]);
    });

    it('без call-through: mock лише фіксує виклики і не змінює матрицю', () => {
      const m = buildMatrix(SYSTEM_3X3);
      const mock = sinon.mock(m);
      // матриця не змінюється, тому для стовпця 1: d = -(1)/(-1) = 1
      mock.expects('mull_add').exactly(3);

      gaussLib.gauss_forward(m);

      mock.verify();
      expect(m.matrix).to.deep.equal(SYSTEM_3X3);
    });
  });

  describe('gauss_forward() з нульовим ведучим елементом', () => {
    it('викликає swap_with_nonzero_row(0), коли m[0][0] == 0', () => {
      const m = buildMatrix([
        [0, 1, 1],
        [1, 1, 3],
      ]);
      const mock = sinon.mock(m);
      // mock замінює (баговий) справжній swap_with_nonzero_row
      mock.expects('swap_with_nonzero_row').once().withExactArgs(0);
      mock.expects('mull_add').never();

      gaussLib.gauss_forward(m);

      mock.verify();
    });
  });

  describe('gauss()', () => {
    it('викликає exists_wrong_row та exists_zero_row рівно по одному разу', () => {
      const m = buildMatrix(SYSTEM_3X3);
      const mock = sinon.mock(m);
      mock.expects('exists_wrong_row').once().withExactArgs().returns(false);
      mock.expects('exists_zero_row').once().withExactArgs().returns(false);

      const result = gaussLib.gauss(m);

      mock.verify();
      expect(result).to.have.lengthOf(3);
    });

    it('не викликає exists_zero_row, якщо exists_wrong_row повернув true', () => {
      const m = buildMatrix(SYSTEM_3X3);
      const mock = sinon.mock(m);
      mock.expects('exists_wrong_row').once().returns(true);
      mock.expects('exists_zero_row').never();

      expect(gaussLib.gauss(m)).to.equal(null);
      mock.verify();
    });
  });

  describe('mock на Matrix.prototype', () => {
    it('gauss для 5x5 з input.txt викликає mull_add 10 разів (n(n-1)/2)', () => {
      const mock = sinon.mock(Matrix.prototype);
      mock.expects('mull_add').exactly(10).callsFake(realMullAdd);

      const fs = require('fs');
      sinon.stub(fs, 'readFileSync').returns(INPUT_TXT);
      const result = gaussLib.gauss(gaussLib.read_input());

      mock.verify();
      expect(result[0]).to.be.closeTo(4.5, 1e-9);
    });
  });

  describe('невиконані очікування', () => {
    it('mock.verify() кидає помилку, якщо метод не викликали', () => {
      const m = new Matrix(2);
      const mock = sinon.mock(m);
      mock.expects('exists_wrong_row').once();

      expect(() => mock.verify()).to.throw(/Expected exists_wrong_row.* once \(never called\)/);
    });

    it('expectation кидає помилку при неочікуваних аргументах', () => {
      const m = new Matrix(2);
      const mock = sinon.mock(m);
      mock.expects('mull_add').withExactArgs(1, 0, 2);

      expect(() => m.mull_add(1, 0, 3)).to.throw(/Unexpected call: mull_add\(1, 0, 3\)/);
    });
  });
});
