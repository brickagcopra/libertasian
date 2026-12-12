import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ListDocumentsQueryDto } from './list-documents-query.dto';

async function parse(query: Record<string, unknown>) {
  const dto = plainToInstance(ListDocumentsQueryDto, query);
  const errors = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });
  return { dto, errors };
}

describe('ListDocumentsQueryDto', () => {
  it('splits a comma-separated documentType into concrete values', async () => {
    const { dto, errors } = await parse({ documentType: 'decision,oca_circular' });
    expect(errors).toHaveLength(0);
    expect(dto.documentType).toEqual(['decision', 'oca_circular']);
  });

  it('still accepts a single legacy value', async () => {
    const { dto, errors } = await parse({ documentType: 'case' });
    expect(errors).toHaveLength(0);
    expect(dto.documentType).toEqual(['case']);
  });

  it('rejects an unknown documentType', async () => {
    const { errors } = await parse({ documentType: 'decision,nope' });
    expect(errors.map((e) => e.property)).toContain('documentType');
  });

  it('accepts a bar subject code and rejects anything else', async () => {
    expect((await parse({ barSubjectCode: 'criminal_law' })).errors).toHaveLength(0);
    const { errors } = await parse({ barSubjectCode: "x' OR 1=1" });
    expect(errors.map((e) => e.property)).toContain('barSubjectCode');
  });
});
