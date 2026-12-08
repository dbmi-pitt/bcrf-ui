import { z } from 'zod';

const MAX_PUCK_DATA_BYTES = 512 * 1024;

// Must match the component names registered in AboutEdit.jsx.
export const PUCK_COMPONENT_TYPES = [
  'HeadingBlock',
  'Space',
  'Heading',
  'Text',
  'Markdown',
  'FlexContainer',
  'FileChooser',
];

export const puckSourceIdSchema = z.string().trim().min(1).max(64);

const puckComponentSchema = z.lazy(() =>
  z.looseObject({
    type: z.enum(PUCK_COMPONENT_TYPES),
    props: z.looseObject({
      id: z.string().min(1).max(255),
      // Slot content of a FlexContainer.
      items: z.array(puckComponentSchema).optional(),
    }),
  }),
);

export const puckDataSchema = z
  .looseObject({
    root: z.looseObject({
      props: z.record(z.string(), z.unknown()).optional(),
    }),
    content: z.array(puckComponentSchema),
    zones: z.record(z.string(), z.array(puckComponentSchema)).optional(),
  })
  .refine(
    (data) => JSON.stringify(data).length <= MAX_PUCK_DATA_BYTES,
    'Page content is too large.',
  );
