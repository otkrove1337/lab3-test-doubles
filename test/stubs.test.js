'use strict';
// STUB — дубль із заздалегідь запрограмованими відповідями.
// Стаби підміняють методи Matrix та функції модуля fs, щоб керувати гілками коду
// і не працювати з диском.
const fs = require('fs');
const sinon = require('sinon');
const { expect, Matrix, gaussLib, buildMatrix, SYSTEM_3X3, INPUT_TXT, GOLDEN_TXT } = require('./helpers');

describe('Stub: підміна методів Matrix', () => {
  afterEach(() => sinon.restore());

  describe('gauss()', () => {
    it('повертає null, коли exists_wrong_row застаблено в true (немає розв\'язку)', () => {
      sinon.stub(Matrix.prototype, 'exists_wrong_row').returns(true);
      const zeroRow = sinon.stub(Matrix.prototype, 'exists_zero_row').returns(false);

      expect(gaussLib.gauss(buildMatrix(SYSTEM_3X3))).to.equal(null);
      // через коротке замикання || exists_zero_row не викликається
      expect(zeroRow).to.not.have.been.called;
    });

    it('повертає null, коли exists_zero_row застаблено в true (безліч розв\'язків)', () => {
      sinon.stub(Matrix.prototype, 'exists_wrong_row').returns(false);
      sinon.stub(Matrix.prototype, 'exists_zero_row').returns(true);

      expect(gaussLib.gauss(buildMatrix(SYSTEM_3X3))).to.equal(null);
    });

    it('переходить до зворотного ходу (gauss_backward), якщо обидві перевірки false', () => {
      // навіть для «поганої» матриці стаби змушують код піти гілкою розв'язання
      sinon.stub(Matrix.prototype, 'exists_wrong_row').returns(false);
      sinon.stub(Matrix.prototype, 'exists_zero_row').returns(false);
      const m = buildMatrix([[1, 1, 2], [0, 0, 0]]);

      const result = gaussLib.gauss(m);
      expect(result).to.be.an('array').with.lengthOf(2);
      expect(result[1]).to.be.NaN; // 0 / 0 — гілку gauss_backward справді виконано
    });
  });

  describe('gauss_backward() зі стабом get()', () => {
    it('обчислює розв\'язок верхньотрикутної системи, заданої стабом', () => {
      // x + 2y = 5 ; 4y = 8  =>  y = 2, x = 1
      const m = new Matrix(2);
      const get = sinon.stub(m, 'get');
      get.withArgs(0, 0).returns(1);
      get.withArgs(0, 1).returns(2);
      get.withArgs(0, 2).returns(5);
      get.withArgs(1, 1).returns(4);
      get.withArgs(1, 2).returns(8);

      expect(gaussLib.gauss_backward(m)).to.deep.equal([1, 2]);
      expect(get).to.have.been.calledWith(1, 1);
      expect(get).to.not.have.been.calledWith(1, 0); // нижче діагоналі не читається
    });

    it('використовує стаби get_rows/get_cols для визначення розміру', () => {
      const m = new Matrix(5);
      sinon.stub(m, 'get_rows').returns(1);
      sinon.stub(m, 'get_cols').returns(2);
      sinon.stub(m, 'get').callsFake((i, j) => [[4, 10]][i][j]);

      expect(gaussLib.gauss_backward(m)).to.deep.equal([2.5]);
    });
  });

  describe('gauss_forward() зі стабом get()', () => {
    it('не викликає mull_add, коли стаб показує нулі під діагоналлю', () => {
      const m = new Matrix(3);
      sinon.stub(m, 'get').callsFake((i, j) => (i === j ? 1 : 0));
      const mullAdd = sinon.stub(m, 'mull_add');

      gaussLib.gauss_forward(m);
      // d = -0/1 = -0, але mull_add все одно викликається для кожної пари рядків
      expect(mullAdd).to.have.callCount(3);
      mullAdd.getCalls().forEach((call) => expect(call.args[2]).to.equal(0));
    });
  });
});

describe('Stub: підміна файлової системи (fs)', () => {
  afterEach(() => sinon.restore());

  describe('read_input()', () => {
    it('читає матрицю з даних, повернутих стабом fs.readFileSync', () => {
      const read = sinon.stub(fs, 'readFileSync').returns('2\n1 2 3\n4 5 6\n');

      const m = gaussLib.read_input();
      expect(read).to.have.been.calledOnceWithExactly('input.txt', 'utf8');
      expect(m).to.be.instanceOf(Matrix);
      expect(m.matrix).to.deep.equal([
        [1, 2, 3],
        [4, 5, 6],
      ]);
    });

    it('читає повний приклад з репозиторію (5x6) без доступу до диска', () => {
      sinon.stub(fs, 'readFileSync').returns(INPUT_TXT);
      const m = gaussLib.read_input();
      expect(m.get_rows()).to.equal(5);
      expect(m.get(4, 5)).to.equal(45);
    });
  });

  describe('read_golden()', () => {
    it('розбиває вміст golden.txt по пробілах', () => {
      const read = sinon.stub(fs, 'readFileSync').withArgs('golden.txt', 'utf8').returns(GOLDEN_TXT);
      expect(gaussLib.read_golden()).to.deep.equal(['4.5', '0.25', '1.25', '-3.75', '2.5']);
      expect(read).to.have.been.calledOnce;
    });
  });

  describe('check_input()', () => {
    const cases = [
      ['коректний файл', '2\n1 2 3\n4 5 6\n', true],
      ['повний приклад', INPUT_TXT, true],
      ['розмір не число', 'x\n1 2 3\n4 5 6\n', false],
      ['від\'ємний розмір', '-2\n1 2 3\n4 5 6\n', false],
      ['не вистачає рядків', '3\n1 2 3 4\n4 5 6 7\n', false],
      ['неправильна кількість стовпців', '2\n1 2\n4 5\n', false],
      ['перший елемент рядка не число', '2\n1 2 3\nabc 5 6\n', false],
    ];
    cases.forEach(([name, content, expected]) => {
      it(`${name} -> ${expected}`, () => {
        sinon.stub(fs, 'readFileSync').returns(content);
        expect(gaussLib.check_input()).to.equal(expected);
      });
    });
  });

  describe('write_in_file()', () => {
    let writeStub;
    let appendStub;

    beforeEach(() => {
      sinon.stub(fs, 'readFileSync').returns('2\n1 2 3\n4 5 6\n');
      writeStub = sinon.stub(fs, 'writeFileSync');
      appendStub = sinon.stub(fs, 'appendFileSync');
    });

    it('записує "no solution", якщо розв\'язку немає (null)', () => {
      gaussLib.write_in_file(null);
      expect(writeStub).to.have.been.calledOnceWithExactly('output.txt', 'no solution');
      expect(appendStub).to.not.have.been.called;
    });

    it('дописує кожне значення, округлене до 7 знаків, без зайвих нулів', () => {
      gaussLib.write_in_file([4.5, 0.24999999999999956, -3.7499999999999996]);
      expect(appendStub).to.have.been.calledThrice;
      expect(appendStub.firstCall).to.have.been.calledWithExactly('output.txt', '4.5 ');
      expect(appendStub.secondCall).to.have.been.calledWithExactly('output.txt', '0.25 ');
      expect(appendStub.thirdCall).to.have.been.calledWithExactly('output.txt', '-3.75 ');
      expect(writeStub).to.not.have.been.called;
    });

    it('записує "wrong imput", якщо вхідні дані некоректні', () => {
      fs.readFileSync.returns('oops\n1 2 3\n');
      gaussLib.write_in_file([1, 2]);
      expect(writeStub).to.have.been.calledOnceWithExactly('output.txt', 'wrong imput');
      expect(appendStub).to.not.have.been.called;
    });
  });
});
