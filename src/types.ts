// about: What a weather and safety report contains
export type Report = {
  id: string;
  city: string;
  country: string;
  sky: string;
  temp: string;
  level: number;
  advice: string;
  lat: string;
  lon: string;
  updated: string;
};

export const levels = ["Take normal care", "Be extra careful", "Avoid travel if you can", "Do not travel"];
