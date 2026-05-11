import { Types } from 'mongoose';
import { CRAService } from './cra.service';

describe('CRAService.findAllCRAByFilter', () => {
  let service: CRAService;
  let craModel: { find: jest.Mock };
  let userService: { findUsersMembers: jest.Mock };
  let bcService: { findBCByFilters: jest.Mock };

  const createUser = (username: string, overrides: Record<string, any> = {}) => {
    const user = new Types.ObjectId() as Types.ObjectId & Record<string, any>;
    user.profileData = { header: { username } };
    user.dateOfStart = '2024-01-01';
    user.dateOfEnd = '';
    user.client = { name: 'Acme' };
    user.jobStatus = 'mission';
    return Object.assign(user, overrides);
  };

  const createCra = (user: any, overrides: Record<string, any> = {}) => ({
    _id: new Types.ObjectId(),
    userId: {
      _id: user._id,
      profileData: user.profileData,
      client: user.client,
      offer: null,
    },
    date: '2026-03',
    status: 'validated',
    listOfActivity: [],
    invoice: null,
    ...overrides,
  });

  const mockCraPopulate = (records: any[]) => {
    craModel.find.mockReturnValue({
      populate: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue(records),
      }),
    });
  };

  const baseFilter = {
    consultant: '',
    month: '2026-03',
    company: [],
    invoice: [],
    status: [],
    type: [],
  };

  beforeEach(() => {
    craModel = { find: jest.fn() };
    userService = { findUsersMembers: jest.fn() };
    bcService = { findBCByFilters: jest.fn().mockResolvedValue([]) };

    service = new CRAService(
      craModel as any,
      {} as any,
      {} as any,
      userService as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      bcService as any,
      {} as any, // EventEmitter2
    );
  });

  // ── helpers ────────────────────────────────────────────────────────────────
  const data = (res: any) => res.data;
  const total = (res: any) => res.total;

  // ── existing filter tests (adapted to { data, total } shape) ──────────────

  it('returns { data, total } shape', async () => {
    const user = createUser('Alpha');
    userService.findUsersMembers.mockResolvedValue([user]);
    mockCraPopulate([createCra(user)]);

    const result = await service.findAllCRAByFilter(baseFilter);

    expect(result).toHaveProperty('data');
    expect(result).toHaveProperty('total');
    expect(Array.isArray(result.data)).toBe(true);
    expect(typeof result.total).toBe('number');
  });

  it('filters signed CRA rows when statusClinet contains signed', async () => {
    const signedUser = createUser('Alpha');
    const waitingUser = createUser('Beta');

    userService.findUsersMembers.mockResolvedValue([signedUser, waitingUser]);
    mockCraPopulate([
      createCra(signedUser, { clientStatus: 'signed' }),
      createCra(waitingUser, { clientStatus: 'sent' }),
    ]);

    const result = await service.findAllCRAByFilter({
      ...baseFilter,
      statusClinet: ['signed'],
    });

    expect(data(result)).toHaveLength(1);
    expect(data(result)[0]).toMatchObject({
      craByUser: expect.objectContaining({ clientStatus: 'signed' }),
      userId: expect.objectContaining({
        profileData: expect.objectContaining({
          header: expect.objectContaining({ username: 'Alpha' }),
        }),
      }),
      bcUser: null,
      totalnb: 0,
    });
  });

  it('maps waitingForSignature to sent and received client statuses', async () => {
    const sentUser     = createUser('Alpha');
    const receivedUser = createUser('Bravo');
    const signedUser   = createUser('Charlie');

    userService.findUsersMembers.mockResolvedValue([sentUser, receivedUser, signedUser]);
    mockCraPopulate([
      createCra(sentUser,     { clientStatus: 'sent' }),
      createCra(receivedUser, { clientStatus: 'received' }),
      createCra(signedUser,   { clientStatus: 'signed' }),
    ]);

    const result = await service.findAllCRAByFilter({
      ...baseFilter,
      statusClinet: ['waitingForSignature'],
    });

    expect(data(result).map((e: any) => e.craByUser.clientStatus)).toEqual([
      'sent',
      'received',
    ]);
  });

  it('maps notSigned to empty clientStatus values and frontend not found cases', async () => {
    const emptyStatusUser   = createUser('Alpha');
    const nullStatusUser    = createUser('Bravo');
    const missingStatusUser = createUser('Charlie');
    const noCraUser         = createUser('Delta');
    const waitingUser       = createUser('Echo');

    userService.findUsersMembers.mockResolvedValue([
      emptyStatusUser, nullStatusUser, missingStatusUser, noCraUser, waitingUser,
    ]);
    mockCraPopulate([
      createCra(emptyStatusUser,   { clientStatus: '' }),
      createCra(nullStatusUser,    { clientStatus: null }),
      createCra(missingStatusUser),
      createCra(waitingUser,       { clientStatus: 'received' }),
    ]);

    const result = await service.findAllCRAByFilter({
      ...baseFilter,
      statusClinet: ['notSigned'],
    });

    expect(data(result).map((e: any) => e.userId.profileData.header.username)).toEqual([
      'Alpha', 'Bravo', 'Charlie', 'Delta',
    ]);
    expect(
      data(result).find((e: any) => e.userId.profileData.header.username === 'Delta')?.craByUser,
    ).toBeNull();
  });

  it('combines statusClinet with the existing CRA status filter', async () => {
    const validatedUnsigned = createUser('Alpha');
    const initUnsigned      = createUser('Bravo');
    const noCraUser         = createUser('Charlie');
    const validatedSigned   = createUser('Delta');

    userService.findUsersMembers.mockResolvedValue([
      validatedUnsigned, initUnsigned, noCraUser, validatedSigned,
    ]);
    mockCraPopulate([
      createCra(validatedUnsigned, { status: 'validated', clientStatus: '' }),
      createCra(initUnsigned,      { status: 'init',      clientStatus: '' }),
      createCra(validatedSigned,   { status: 'validated', clientStatus: 'signed' }),
    ]);

    const result = await service.findAllCRAByFilter({
      ...baseFilter,
      status:      ['validated'],
      statusClinet: ['notSigned'],
    });

    expect(data(result)).toHaveLength(1);
    expect(data(result)[0]).toMatchObject({
      craByUser: expect.objectContaining({ status: 'validated', clientStatus: '' }),
      userId: expect.objectContaining({
        profileData: expect.objectContaining({
          header: expect.objectContaining({ username: 'Alpha' }),
        }),
      }),
    });
  });

  // ── pagination tests ───────────────────────────────────────────────────────

  describe('pagination', () => {
    const makeUsers = (count: number) =>
      Array.from({ length: count }, (_, i) => createUser(`User${String(i + 1).padStart(2, '0')}`));

    const setupUsers = (users: any[]) => {
      userService.findUsersMembers.mockResolvedValue(users);
      mockCraPopulate(users.map((u) => createCra(u)));
    };

    it('total reflects the full unsliced count', async () => {
      const users = makeUsers(25);
      setupUsers(users);

      const result = await service.findAllCRAByFilter({ ...baseFilter, page: 1, limit: 10 });

      expect(total(result)).toBe(25);
    });

    it('returns first page with correct slice', async () => {
      const users = makeUsers(25);
      setupUsers(users);

      const result = await service.findAllCRAByFilter({ ...baseFilter, page: 1, limit: 10 });

      expect(data(result)).toHaveLength(10);
      expect(data(result)[0].userId.profileData.header.username).toBe('User01');
      expect(data(result)[9].userId.profileData.header.username).toBe('User10');
    });

    it('returns second page with correct slice', async () => {
      const users = makeUsers(25);
      setupUsers(users);

      const result = await service.findAllCRAByFilter({ ...baseFilter, page: 2, limit: 10 });

      expect(data(result)).toHaveLength(10);
      expect(data(result)[0].userId.profileData.header.username).toBe('User11');
      expect(data(result)[9].userId.profileData.header.username).toBe('User20');
    });

    it('returns partial last page', async () => {
      const users = makeUsers(25);
      setupUsers(users);

      const result = await service.findAllCRAByFilter({ ...baseFilter, page: 3, limit: 10 });

      expect(data(result)).toHaveLength(5);
      expect(data(result)[0].userId.profileData.header.username).toBe('User21');
    });

    it('returns empty data for page beyond total', async () => {
      const users = makeUsers(5);
      setupUsers(users);

      const result = await service.findAllCRAByFilter({ ...baseFilter, page: 10, limit: 10 });

      expect(data(result)).toHaveLength(0);
      expect(total(result)).toBe(5);
    });

    it('returns all results when limit is 0 (no pagination)', async () => {
      const users = makeUsers(30);
      setupUsers(users);

      const result = await service.findAllCRAByFilter({ ...baseFilter, limit: 0 });

      expect(data(result)).toHaveLength(30);
      expect(total(result)).toBe(30);
    });

    it('returns all results when limit and page are omitted', async () => {
      const users = makeUsers(15);
      setupUsers(users);

      const result = await service.findAllCRAByFilter(baseFilter);

      expect(data(result)).toHaveLength(15);
      expect(total(result)).toBe(15);
    });

    it('total is unchanged regardless of page requested', async () => {
      const users = makeUsers(12);
      setupUsers(users);

      const page1 = await service.findAllCRAByFilter({ ...baseFilter, page: 1, limit: 5 });
      const page2 = await service.findAllCRAByFilter({ ...baseFilter, page: 2, limit: 5 });

      expect(total(page1)).toBe(total(page2));
      expect(total(page1)).toBe(12);
    });

    it('applies filters before paginating — total reflects filtered count', async () => {
      const validatedUser1 = createUser('Alpha');
      const validatedUser2 = createUser('Beta');
      const pendingUser    = createUser('Charlie');

      userService.findUsersMembers.mockResolvedValue([validatedUser1, validatedUser2, pendingUser]);
      mockCraPopulate([
        createCra(validatedUser1, { status: 'validated' }),
        createCra(validatedUser2, { status: 'validated' }),
        createCra(pendingUser,    { status: 'waitingtoactivate' }),
      ]);

      const result = await service.findAllCRAByFilter({
        ...baseFilter,
        status: ['validated'],
        page: 1,
        limit: 10,
      });

      expect(total(result)).toBe(2);
      expect(data(result)).toHaveLength(2);
    });

    it('page 1 limit 1 returns only the first sorted entry', async () => {
      const users = makeUsers(5);
      setupUsers(users);

      const result = await service.findAllCRAByFilter({ ...baseFilter, page: 1, limit: 1 });

      expect(data(result)).toHaveLength(1);
      expect(data(result)[0].userId.profileData.header.username).toBe('User01');
      expect(total(result)).toBe(5);
    });
  });
});
