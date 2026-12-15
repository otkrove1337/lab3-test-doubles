'use strict';
// FAKE — спрощена, але робоча реалізація залежності.
// 1) Клас FakeMatrix замість справжнього Matrix.
// 2) sinon.fake — функції-дублі з наперед заданою поведінкою (sinon.replace).
const fs = require('fs');
const sinon = require('sinon');
const { expect, Matrix, gaussLib, SYSTEM_3X3 } = require('./helpers');
const FakeMatrix = require('./fakes/FakeMatrix');

describe('Fake: FakeMatrix замість класу Matrix', () => {
  afterEach(() => sinon.restore());

  it('gauss() розв\'язує систему 3x3 на FakeMatrix (2, 3, -1)', () => {
    const fake = new FakeMatrix(SYSTEM_3X3);
    const result = gaussLib.gauss(fake);
    [2, 3, -1].forEach((v, i) => expect(result[i]).to.be.closeTo(v, 1e-9));
  });

  it('журнал FakeMatrix показує виконані елементарні перетворення', () => {
    const fake = new FakeMatrix(SYSTEM_3X3);
    gaussLib.gauss_forward(fake);
    expect(fake.log).to.deep.equal([
      ['mull_add', 1, 0, 1.5],
      ['mull_add', 2, 0, 1],
      ['mull_add', 2, 1, -4],
    ]);
  });

  it('gauss() повертає null для несумісної системи', () => {
    expect(gaussLib.gauss(new FakeMatrix([[1, 1, 2], [1, 1, 3]]))).to.equal(null);
  });

  it('gauss() повертає null для системи з безліччю розв\'язків', () => {
    expect(gaussLib.gauss(new FakeMatrix([[1, 2, 3], [2, 4, 6]]))).to.equal(null);
  });

  it('gauss() на FakeMatrix з нульовим ведучим елементом (2x2) виконує перестановку', () => {
    // y = 1 ; x + y = 3  ->  x = 2, y = 1
    const fake = new FakeMatrix([[0, 1, 1], [1, 1, 3]]);
    expect(gaussLib.gauss(fake)).to.deep.equal([2, 1]);
    expect(fake.log).to.deep.equal([['swap_with_nonzero_row', 0]]);
  });

  it('FakeMatrix і Matrix дають однаковий результат на однакових даних', () => {
    const real = new Matrix(3);
    SYSTEM_3X3.forEach((row, i) => row.forEach((v, j) => real.set(i, j, v)));
    expect(gaussLib.gauss(new FakeMatrix(SYSTEM_3X3))).to.deep.equal(gaussLib.gauss(real));
  });
});

describe('Fake: sinon.fake', () => {
  afterEach(() => sinon.restore());

  it('об\'єкт-матриця 1x2 повністю зібраний із sinon.fake', () => {
    const data = [[2, 8]];
    const m = {
      get_rows: sinon.fake.returns(1),
      get_cols: sinon.fake.returns(2),
      get: sinon.fake((i, j) => data[i][j]),
      mull_add: sinon.fake(),
      swap_with_nonzero_row: sinon.fake(),
      exists_wrong_row: sinon.fake.returns(false),
      exists_zero_row: sinon.fake.returns(false),
    };

    expect(gaussLib.gauss(m)).to.deep.equal([4]);
    expect(m.mull_add).to.not.have.been.called;
    expect(m.swap_with_nonzero_row).to.not.have.been.called;
    expect(m.exists_wrong_row).to.have.been.calledOnce;
    expect(m.get).to.have.been.calledWith(0, 0);
  });

  it('sinon.replace(fs.readFileSync, sinon.fake.returns(...)) для read_input', () => {
    const fakeRead = sinon.fake.returns('1\n2 8\n');
    sinon.replace(fs, 'readFileSync', fakeRead);

    const m = gaussLib.read_input();

    expect(fakeRead).to.have.been.calledOnceWith('input.txt');
    expect(m.matrix).to.deep.equal([[2, 8]]);
    expect(gaussLib.gauss(m)).to.deep.equal([4]);
  });

  it('sinon.fake.throws імітує помилку читання файлу', () => {
    sinon.replace(fs, 'readFileSync', sinon.fake.throws(new Error('ENOENT')));
    expect(() => gaussLib.read_golden()).to.throw('ENOENT');
  });

  it('sinon.replace на прототипі: фейковий exists_zero_row', () => {
    sinon.replace(Matrix.prototype, 'exists_zero_row', sinon.fake.returns(true));
    const m = new Matrix(1);
    m.set(0, 0, 2);
    m.set(0, 1, 8);
    expect(gaussLib.gauss(m)).to.equal(null);
    expect(Matrix.prototype.exists_zero_row).to.have.been.calledOn(m);
  });
});
