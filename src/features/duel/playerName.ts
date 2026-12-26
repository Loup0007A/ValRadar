export const NAME_PATTERN = '[A-Za-z0-9_]{2,16}';

export const isValidName = (name: string): boolean => new RegExp(`^${NAME_PATTERN}$`).test(name);
