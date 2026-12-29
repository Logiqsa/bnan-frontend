export const SAUDI_CURRICULUM_ID = "6a98aa9a38c298373b0979c3";
export const SAUDI_CURRICULUM_PATH = "/curricula/saudi";
export const saudiRegisterPath = (packageId?: string) => `/register/student?curriculum=${SAUDI_CURRICULUM_ID}${packageId ? `&package=${packageId}` : ""}`;
