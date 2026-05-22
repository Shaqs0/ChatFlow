export type PersonSummary = {
	name: string;
	surname: string;
	tag?: string;
	image?: {
    imageId: string;
    url: string;
  };
};

export type PersonImage = {
  imageId: string;
  url: string;
};

export type PersonProfile = {
  name: string;
  surname: string;
  tag: string;
  description: string;
  images: PersonImage[];
};