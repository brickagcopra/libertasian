import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { ListTemplatesQueryDto } from './list-templates-query.dto';

async function errorsFor(input: Record<string, unknown>) {
  const dto = plainToInstance(ListTemplatesQueryDto, input);
  return { dto, errors: await validate(dto, { whitelist: true, forbidNonWhitelisted: true }) };
}

describe('ListTemplatesQueryDto', () => {
  it('accepts a known practice area, category and search term', async () => {
    const { errors, dto } = await errorsFor({
      practiceArea: 'data_privacy_tech',
      category: 'policy',
      q: '  breach  ',
    });
    expect(errors).toHaveLength(0);
    expect(dto.q).toBe('breach');
  });

  it('rejects an unknown practice area', async () => {
    const { errors } = await errorsFor({ practiceArea: 'astrology' });
    expect(errors.map((e) => e.property)).toEqual(['practiceArea']);
  });

  it('rejects an unknown category and a one-character search', async () => {
    const { errors } = await errorsFor({ category: 'poem', q: 'a' });
    expect(errors.map((e) => e.property).sort()).toEqual(['category', 'q']);
  });

  it('rejects non-whitelisted params', async () => {
    const { errors } = await errorsFor({ isActive: 'false' });
    expect(errors).toHaveLength(1);
  });
});
