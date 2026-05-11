import { HttpException } from '@nestjs/common';
import { CagnotteService } from './cagnotte.service';

describe('CagnotteService', () => {
  const createService = (aggregate = jest.fn()) =>
    new CagnotteService(
      { aggregate } as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
    );

  it('builds admin KPI data from an aggregated monthly result set', async () => {
    const aggregate = jest.fn().mockResolvedValue([
      { _id: '2026-01', totalThisMonth: 100, extracted: 20 },
      { _id: '2026-02', totalThisMonth: 50.5, extracted: 10.25 },
    ]);
    const service = createService(aggregate);

    await expect(service.getAdminKPI('2026-02')).resolves.toEqual({
      EarningData: [100, 50.5],
      ExpenseData: [-20, -10.25],
      MonthData: ['2026-01', '2026-02'],
      sumEarningMonth: 50.5,
      sumExpenseMonth: 10.25,
    });

    expect(aggregate).toHaveBeenCalledTimes(1);
  });

  it('rejects invalid months for admin KPI requests', async () => {
    const service = createService();

    await expect(service.getAdminKPI('invalid-month')).rejects.toBeInstanceOf(
      HttpException,
    );
  });
});
