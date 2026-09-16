import {
  AffindaParseError,
  AffindaResumeParserService,
} from '@/job/job-application/service/resume/affinda-resume-parser.service';

function jsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
    headers: { get: () => 'application/json' },
  } as unknown as Response;
}

describe('AffindaResumeParserService', () => {
  let service: AffindaResumeParserService;
  let fetchSpy: jest.SpiedFunction<typeof fetch>;

  beforeEach(() => {
    service = new AffindaResumeParserService();
    fetchSpy = jest.spyOn(global, 'fetch');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('returns typed data on a successful parse', async () => {
    const data = { person: { name: { given: 'Rohan', family: 'Sharma' } } };
    fetchSpy.mockResolvedValue(
      jsonResponse(200, {
        data,
        meta: { document: { classification: { label: 'resume' } } },
      }),
    );

    const result = await service.parse(Buffer.from('file'), 'resume.pdf');

    expect(result).toEqual(data);
  });

  it('posts to /v1/parse with the file as multipart form data and no Authorization header', async () => {
    const data = { person: { name: { given: 'Rohan' } } };
    fetchSpy.mockResolvedValue(jsonResponse(200, { data }));

    await service.parse(Buffer.from('file'), 'resume.pdf');

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, options] = fetchSpy.mock.calls[0] as [
      string,
      RequestInit | undefined,
    ];
    expect(url).toContain('/v1/parse');
    expect(options?.method).toBe('POST');
    expect(options?.body).toBeInstanceOf(FormData);
    const headers = options?.headers as Record<string, string> | undefined;
    expect(headers?.Authorization).toBeUndefined();
  });

  it.each([
    [400, 'client_error'],
    [415, 'client_error'],
    [422, 'client_error'],
    [429, 'client_error'],
    [500, 'server_error'],
    [502, 'server_error'],
    [503, 'server_error'],
  ])('maps HTTP %s to reason %s', async (status, reason) => {
    fetchSpy.mockResolvedValue(
      jsonResponse(status, { error: 'boom', code: 'some_code' }),
    );

    const error = await service
      .parse(Buffer.from('file'), 'resume.pdf')
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(AffindaParseError);
    expect((error as AffindaParseError).reason).toBe(reason);
  });

  it.each([[401], [403]])(
    'treats HTTP %s as a parser/license misconfiguration, never a caller auth error',
    async (status) => {
      fetchSpy.mockResolvedValue(jsonResponse(status, { error: 'boom' }));

      const error = await service
        .parse(Buffer.from('file'), 'resume.pdf')
        .catch((e: unknown) => e);

      expect(error).toBeInstanceOf(AffindaParseError);
      expect((error as AffindaParseError).reason).toBe('server_error');
      expect((error as AffindaParseError).message).not.toMatch(/auth/i);
    },
  );

  it("maps HTTP 504 (the container's own deadline signal) to a timeout", async () => {
    fetchSpy.mockResolvedValue(
      jsonResponse(504, { error: 'deadline', code: 'deadline' }),
    );

    const error = await service
      .parse(Buffer.from('file'), 'resume.pdf')
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(AffindaParseError);
    expect((error as AffindaParseError).reason).toBe('timeout');
  });

  it('treats a client-side abort as a distinct, safe timeout error', async () => {
    fetchSpy.mockImplementation(() => {
      const error = new Error('The operation was aborted');
      error.name = 'AbortError';
      return Promise.reject(error);
    });

    await expect(
      service.parse(Buffer.from('file'), 'resume.pdf'),
    ).rejects.toMatchObject({ reason: 'timeout' });
  });

  it('treats a network failure (e.g. container unreachable) as a distinct, safe error', async () => {
    fetchSpy.mockRejectedValue(new Error('connect ECONNREFUSED'));

    await expect(
      service.parse(Buffer.from('file'), 'resume.pdf'),
    ).rejects.toMatchObject({ reason: 'network_error' });
  });

  it('treats a malformed (non-JSON) response as a distinct, safe error', async () => {
    fetchSpy.mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.reject(new Error('Unexpected token')),
      headers: { get: () => 'text/html' },
    } as unknown as Response);

    await expect(
      service.parse(Buffer.from('file'), 'resume.pdf'),
    ).rejects.toMatchObject({ reason: 'malformed_response' });
  });

  it('treats a response with no data as malformed', async () => {
    fetchSpy.mockResolvedValue(jsonResponse(200, { meta: {} }));

    await expect(
      service.parse(Buffer.from('file'), 'resume.pdf'),
    ).rejects.toMatchObject({ reason: 'malformed_response' });
  });

  it('treats meta.document.classification.label = "not_resume" as a parse failure, even on HTTP 200', async () => {
    fetchSpy.mockResolvedValue(
      jsonResponse(200, {
        data: { person: {} },
        meta: { document: { classification: { label: 'not_resume' } } },
      }),
    );

    await expect(
      service.parse(Buffer.from('file'), 'resume.pdf'),
    ).rejects.toMatchObject({ reason: 'not_a_resume' });
  });

  it('accepts an "uncertain" classification as parseable (best effort, not a hard failure)', async () => {
    const data = { person: { name: { given: 'Rohan' } } };
    fetchSpy.mockResolvedValue(
      jsonResponse(200, {
        data,
        meta: { document: { classification: { label: 'uncertain' } } },
      }),
    );

    const result = await service.parse(Buffer.from('file'), 'resume.pdf');
    expect(result).toEqual(data);
  });
});
