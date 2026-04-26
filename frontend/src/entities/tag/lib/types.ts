export interface Tag {
  id: string;
  name: string;
  color: string;
}

export interface TagCreateInput {
  name: string;
  color?: string;
}

export type TagUpdateInput = Partial<TagCreateInput>;
