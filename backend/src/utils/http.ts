import { BadRequestError } from '../errors/AppError';

export function getParam(value: string | string[] | undefined, name = 'id'): string {
  const param = Array.isArray(value) ? value[0] : value;
  if (!param) {
    throw new BadRequestError(`Missing route parameter: ${name}`);
  }
  return param;
}