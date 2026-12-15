'use strict';
// SPY — «шпигун»: обгортає справжню функцію (поведінка не змінюється),
// а лише запам'ятовує виклики, аргументи, результати та порядок викликів.
const fs = require('fs');
const sinon = require('sinon');
const { expect, Matrix, gaussLib, buildMatrix, SYSTEM_3X3, INPUT_TXT } = require('./helpers');

describe('Spy: спостереження за викликами', () => {
  afterEach(() => sinon.restore());

  describe('методи Matrix під час gauss()', () => {
    let mullAdd;
    let wrongRow;
    let zeroRow;
    let result;

    beforeEach(() => {
      mullAdd = sinon.spy(Matrix.prototype, 'mull_add');
      wrongRow = sinon.spy(Matrix.prototype, 'exists_wrong_row');
      zeroRow = sinon.spy(Matrix.prototype, 'exists_zero_row');
      result = gaussLib.gauss(buildMatrix(SYSTEM_3X3));
    });

    it('справжня поведінка зберігається (розв\'язок 2, 3, -1)', () => {
      [2, 3, -1].forEach((v, i) => expect(result[i]).to.be.closeTo(v, 1e-9));
    });

    it('mull_add викликано 3 рази з потрібними аргументами', () => {
      expect(mullAdd).to.have.been.calledThrice;
      expect(mullAdd).to.have.been.calledWith(1, 0, 1.5);
      expect(mullAdd).to.have.been.calledWith(2, 0, 1);
      expect(mullAdd.thirdCall).to.have.been.calledWithExactly(2, 1, -4);
    });

    it('порядок: прямий хід -> exists_wrong_row -> exists_zero_row', () => {
      expect(mullAdd).to.have.been.calledBefore(wrongRow);
      expect(wrongRow).to.have.been.calledBefore(zeroRow);
      expect(wrongRow).to.have.been.calledOnce;
      expect(wrongRow).to.have.returned(false);
      expect(zeroRow).to.have.returned(false);
    });

    it('методи викликаються на тому самому об\'єкті (this)', () => {
      const instance = mullAdd.firstCall.thisValue;
      expect(instance).to.be.instanceOf(Matrix);
      expect(wrongRow).to.have.been.calledOn(instance);
    });
  });

  describe('spy на конкретному екземплярі', () => {
    it('gauss_backward читає кожен діагональний елемент через get()', () => {
      const m = buildMatrix(SYSTEM_3X3);
      gaussLib.gauss_forward(m);
      const get = sinon.spy(m, 'get');

      gaussLib.gauss_backward(m);

      expect(get).to.have.been.calledWith(0, 0);
      expect(get).to.have.been.calledWith(1, 1);
      expect(get).to.have.been.calledWith(2, 2);
      // справжнє значення повертається без змін
      expect(get).to.have.returned(-1);
    });

    it('swap_with_nonzero_row не викликається, якщо ведучі елементи ненульові', () => {
      const m = buildMatrix(SYSTEM_3X3);
      const swap = sinon.spy(m, 'swap_with_nonzero_row');
      gaussLib.gauss_forward(m);
      expect(swap).to.not.have.been.called;
    });
  });

  describe('spy на fs', () => {
    it('read_input/read_golden звертаються до правильних файлів', () => {
      // stub під spy-інтерфейсом: стаб у Sinon — це також spy
      const read = sinon.stub(fs, 'readFileSync');
      read.withArgs('input.txt').returns(INPUT_TXT);
      read.withArgs('golden.txt').returns('1 2');

      gaussLib.read_input();
      gaussLib.read_golden();

      expect(read).to.have.been.calledTwice;
      expect(read.firstCall).to.have.been.calledWith('input.txt', 'utf8');
      expect(read.secondCall).to.have.been.calledWith('golden.txt', 'utf8');
    });
  });

  describe('анонімний spy-обгортка над функцією', () => {
    it('фіксує аргументи та результати is_real', () => {
      const isReal = sinon.spy(gaussLib.is_real);
      isReal('1.5');
      isReal('1..5');
      expect(isReal).to.have.been.calledTwice;
      expect(isReal.firstCall).to.have.returned(true);
      expect(isReal.secondCall).to.have.returned(false);
    });

    it('sinon.spy() як callback для перебору розв\'язків', () => {
      const callback = sinon.spy();
      gaussLib.gauss(buildMatrix(SYSTEM_3X3)).forEach(callback);
      expect(callback).to.have.callCount(3);
      expect(callback).to.have.been.calledWith(sinon.match.number, 2);
    });
  });
});
