import { z } from 'zod';

export const dateStringSchema = z.coerce.date<string>();

export const numberStringSchema = z.coerce.number<string>();

export const stringSchema = z.string().trim();
