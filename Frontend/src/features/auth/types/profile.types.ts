export interface Profile {
  name: string;
  surname: string;
  tag: string;
  description: string;
  images: { imageId: string; url: string }[];
}
