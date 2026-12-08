/**
 * Edit Profile wizard contract.
 *
 * Adding a screen later only needs one new entry in PROFILE_STEPS (plus any new
 * draft keys in INITIAL_DRAFT). All controls are generic and config-driven.
 */

export type EditProfileValue = string | string[];
export type EditProfileDraft = Record<string, EditProfileValue>;
export type EditProfileErrors = Record<string, string>;

export type ChoiceOption = {
  label: string;
  value: string;
  /** Ionicons name shown on tiles, chips and dropdown rows. */
  icon?: string;
  /** Optional supporting line under the option label. */
  description?: string;
};

type FieldBase = {
  key: string;
  label: string;
  /** Optional hint under the label. */
  caption?: string;
  /** row = label left + control right; stacked = label above. */
  container?: "row" | "stacked";
  required?: boolean;
  /** Leading icon for text inputs and dropdown triggers. */
  icon?: string;
  /** User dropdown key — when set, the options come from GET /user/dropdowns. */
  artifactKey?: string;
};

export type ProfileField =
  | (FieldBase & {
      type: "text";
      placeholder?: string;
      keyboardType?: "default" | "numeric" | "phone-pad" | "email-address";
      autoCapitalize?: "none" | "sentences" | "words" | "characters";
      maxLength?: number;
    })
  | (FieldBase & {
      type: "textarea";
      placeholder?: string;
      numberOfLines?: number;
      maxLength?: number;
    })
  | (FieldBase & {
      type: "date";
      placeholder?: string;
    })
  | (FieldBase & {
      type: "note";
      text: string;
      icon?: string;
    })
  | (FieldBase & {
      type: "single";
      options: ChoiceOption[];
      /** list = radio rows; chips = segmented pills; dropdown = bottom sheet. */
      layout?: "list" | "chips" | "dropdown";
      searchable?: boolean;
    })
  | (FieldBase & {
      type: "multi";
      options: ChoiceOption[];
      /** grid = icon tiles; chips = wrapping pills; dropdown = bottom sheet. */
      layout?: "grid" | "chips" | "dropdown";
      searchable?: boolean;
      minSelections?: number;
      maxSelections?: number;
    });

export type ProfileStepKind = "form" | "photos" | "review";

export type ProfileStep = {
  id: string;
  title: string;
  subtitle: string;
  /** Small overline above the title, e.g. "LET'S GET STARTED". */
  eyebrow?: string;
  icon?: string;
  kind?: ProfileStepKind;
  fields: ProfileField[];
};

const option = (label: string, value = label, icon?: string): ChoiceOption => ({
  label,
  value,
  icon,
});

export const YES_NO: ChoiceOption[] = [option("Yes"), option("No")];
export const YES_NO_DK: ChoiceOption[] = [...YES_NO, option("Don't know")];
export const MARITAL_STATUS: ChoiceOption[] = [
  option("Never married"),
  option("Divorced"),
  option("Widowed"),
  option("Separated"),
];
export const LANGUAGES: ChoiceOption[] = [
  "English",
  "Hindi",
  "Telugu",
  "Tamil",
  "Kannada",
  "Malayalam",
  "Bengali",
  "Marathi",
].map((language) => option(language));
export const RELIGIONS: ChoiceOption[] = [
  "Hindu",
  "Muslim",
  "Christian",
  "Sikh",
  "Jain",
  "Buddhist",
  "Parsi",
  "Other",
].map((name) => option(name));
export const STAR_SIGNS: ChoiceOption[] = [
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces",
].map((sign) => option(sign));
export const EDUCATION: ChoiceOption[] = [
  "High school",
  "Diploma",
  "B-tech",
  "B.Sc",
  "B.Com",
  "BA",
  "M-tech",
  "M.Sc",
  "MBA",
  "PhD",
  "Other",
].map((name) => option(name));
export const EMPLOYMENT: ChoiceOption[] = [
  "Private sector",
  "Government",
  "Public sector",
  "Self employed",
  "Business",
  "Student",
  "Retired",
  "Homemaker",
].map((name) => option(name));
export const INCOMES: ChoiceOption[] = [
  "Below 4 LPA",
  "4 - 8 LPA",
  "8 - 12 LPA",
  "12 - 20 LPA",
  "20 - 35 LPA",
  "Above 35 LPA",
  "Not disclosed",
].map((name) => option(name));
export const INDIAN_STATES: ChoiceOption[] = [
  "Andhra Pradesh",
  "Assam",
  "Bihar",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Tamil Nadu",
  "Telangana",
  "Uttar Pradesh",
  "West Bengal",
  "Other",
].map((name) => option(name));
export const CITIES: ChoiceOption[] = [
  "Hyderabad",
  "Bengaluru",
  "Chennai",
  "Mumbai",
  "Delhi",
  "Pune",
  "Kolkata",
  "Ahmedabad",
  "Kochi",
  "Coimbatore",
  "Jaipur",
  "Lucknow",
  "Other",
].map((name) => option(name));
export const PROFESSIONS: ChoiceOption[] = [
  "Any",
  "Software Engg.",
  "Doctor",
  "Teacher",
  "Accountant",
  "Banker",
  "Business owner",
  "Government employee",
  "Other",
].map((name) => option(name));
export const AGES: ChoiceOption[] = Array.from({ length: 40 }, (_, index) => {
  const age = String(index + 21);
  return option(age);
});

export const INTERESTS: ChoiceOption[] = [
  option("Photography", "Photography", "camera-outline"),
  option("Shopping", "Shopping", "bag-handle-outline"),
  option("Karaoke", "Karaoke", "musical-notes-outline"),
  option("Yoga", "Yoga", "fitness-outline"),
  option("Tennis", "Tennis", "fitness-outline"),
  option("Cooking", "Cooking", "restaurant-outline"),
  option("Run", "Run", "fitness-outline"),
  option("Swimming", "Swimming", "fitness-outline"),
  option("Traveling", "Traveling", "airplane-outline"),
  option("Extreme", "Extreme", "flash-outline"),
  option("Drink", "Drink", "wine-outline"),
  option("Music", "Music", "musical-notes-outline"),
  option("Video games", "Video games", "game-controller-outline"),
  option("Art", "Art", "brush-outline"),
];

export const MAX_GALLERY_PHOTOS = 6;

export const INITIAL_DRAFT: EditProfileDraft = {};

export const PROFILE_STEPS: ProfileStep[] = [
  {
    id: "identity",
    eyebrow: "Let's get started",
    icon: "person-outline",
    title: "I Am",
    subtitle:
      "Tell us how you identify. This helps us introduce you to the right people.",
    fields: [
      {
        key: "iAm",
        label: "I am a",
        type: "single",
        layout: "list",
        required: true,
        options: [
          {
            label: "Woman",
            value: "Woman",
            icon: "female-outline",
          },
          {
            label: "Man",
            value: "Man",
            icon: "male-outline",
          },
          {
            label: "Choose another",
            value: "Choose another",
            icon: "transgender-outline",
          },
        ],
      },
      {
        key: "shortIntro",
        label: "About me",
        caption: "A short intro helps others start a conversation.",
        type: "textarea",
        container: "stacked",
        required: true,
        icon: "chatbubble-outline",
        placeholder: "In one or two lines, tell us about yourself...",
        numberOfLines: 3,
        maxLength: 180,
      },
      {
        key: "identityNote",
        label: "",
        type: "note",
        icon: "lock-closed-outline",
        text: "You can change this anytime. Your identity is only shared with verified members.",
      },
    ],
  },
  {
    id: "basic",
    icon: "id-card-outline",
    title: "Basic Details",
    subtitle: "The essentials that everyone will see on your profile.",
    fields: [
      {
        key: "fullName",
        label: "Full name",
        type: "text",
        icon: "person-outline",
        placeholder: "Your full name",
        required: true,
      },
      {
        key: "dob",
        label: "Date of birth",
        type: "date",
        icon: "calendar-outline",
        required: true,
      },
      // {
      //   key: "phone",
      //   label: "Phone number",
      //   type: "text",
      //   icon: "call-outline",
      //   keyboardType: "phone-pad",
      //   autoCapitalize: "none",
      //   placeholder: "Your phone number",
      //   maxLength: 15,
      //   required: true,
      // },

      {
        key: "state",
        label: "State",
        type: "single",
        layout: "dropdown",
        icon: "location-outline",
        searchable: true,
        artifactKey: "states",
        options: INDIAN_STATES,
        required: true,
      },

      {
        key: "city",
        label: "Current city",
        type: "single",
        layout: "dropdown",
        icon: "location-outline",
        searchable: true,
        artifactKey: "cities",
        options: CITIES,
        required: true,
      },
    ],
  },
  {
    id: "about",
    icon: "chatbubble-outline",
    title: "Your Story",
    subtitle: "Go a little deeper — share what makes you, you.",
    fields: [
      {
        key: "about",
        label: "Your story",
        type: "textarea",
        container: "stacked",
        required: true,
        numberOfLines: 5,
        maxLength: 600,
        placeholder:
          "Tell us about yourself, your journey and what you're looking for...",
      },
    ],
  },
  {
    id: "interests",
    icon: "heart-outline",
    title: "Your Interests",
    subtitle:
      "Select a few of your interests and let everyone know what you're passionate about.",
    fields: [
      {
        key: "interests",
        label: "Choose your interests",
        type: "multi",
        layout: "grid",
        artifactKey: "interests",
        options: INTERESTS,
        required: true,
        minSelections: 3,
        maxSelections: 8,
      },
    ],
  },
  {
    id: "demographics",
    icon: "people-outline",
    title: "Your Demographic Details",
    subtitle: "Share a little about your lifestyle and background.",
    fields: [
      {
        key: "height",
        label: "Height",
        type: "text",
        icon: "resize-outline",
        placeholder: "e.g. 5'0\"",
      },
      {
        key: "relationship",
        label: "Relationship",
        type: "single",
        layout: "dropdown",
        icon: "heart-outline",
        artifactKey: "marital-statuses",
        options: MARITAL_STATUS,
      },
      {
        key: "kids",
        label: "Kids",
        type: "single",
        layout: "dropdown",
        icon: "people-outline",
        options: YES_NO,
      },
      {
        key: "drinkingSmoking",
        label: "Drinking & Smoking",
        type: "single",
        layout: "dropdown",
        icon: "wine-outline",
        options: YES_NO,
      },
      {
        key: "language",
        label: "Language",
        type: "multi",
        layout: "dropdown",
        icon: "language-outline",
        searchable: true,
        artifactKey: "languages",
        options: LANGUAGES,
      },
      {
        key: "starSign",
        label: "Star sign",
        type: "single",
        layout: "dropdown",
        icon: "star-outline",
        searchable: true,
        artifactKey: "star-signs",
        options: STAR_SIGNS,
      },
      {
        key: "pets",
        label: "Pets",
        type: "single",
        layout: "dropdown",
        icon: "paw-outline",
        options: YES_NO,
      },
    ],
  },
  {
    id: "religion",
    icon: "sparkles-outline",
    title: "Your Religion Details",
    subtitle: "Add your religious background and any preferences.",
    fields: [
      {
        key: "religion",
        label: "Religion",
        type: "single",
        layout: "dropdown",
        icon: "sparkles-outline",
        searchable: true,
        artifactKey: "religions",
        options: RELIGIONS,
      },
      {
        key: "otherCaste",
        label: "Willing to marry from other caste also",
        type: "single",
        layout: "dropdown",
        options: YES_NO,
      },
      { key: "caste", label: "Caste", type: "text", placeholder: "Your caste" },
      {
        key: "subCaste",
        label: "Sub Caste",
        type: "text",
        placeholder: "Your sub caste",
      },
      {
        key: "dosham",
        label: "Dosham",
        type: "single",
        layout: "dropdown",
        options: YES_NO_DK,
      },
    ],
  },
  {
    id: "personal",
    icon: "home-outline",
    title: "Your Personal Details",
    subtitle: "A closer look at your family and personal situation.",
    fields: [
      {
        key: "maritalStatus",
        label: "Marital Status",
        type: "single",
        layout: "dropdown",
        artifactKey: "marital-statuses",
        options: MARITAL_STATUS,
      },
      {
        key: "childrenCount",
        label: "No.Of Children",
        type: "text",
        keyboardType: "numeric",
        maxLength: 2,
        placeholder: "Number of children",
      },
      {
        key: "childrenLivingWith",
        label: "Is Children living with you?",
        type: "single",
        layout: "dropdown",
        options: [
          option("With me"),
          option("With partner"),
          option("With family"),
          option("Not applicable"),
        ],
      },
      {
        key: "familyStatus",
        label: "Family Status",
        type: "single",
        layout: "dropdown",
        icon: "business-outline",
        options: [
          option("Lower class"),
          option("Middle class"),
          option("Upper middle class"),
          option("Upper class"),
        ],
      },
      {
        key: "familyType",
        label: "Family Type",
        type: "single",
        layout: "dropdown",
        options: [option("Joint"), option("Nuclear")],
      },
      {
        key: "disability",
        label: "Any Disability?",
        type: "single",
        layout: "dropdown",
        options: YES_NO,
      },
    ],
  },
  {
    id: "professional",
    icon: "briefcase-outline",
    title: "Your Professional Details",
    subtitle: "Your education, work and income details.",
    fields: [
      {
        key: "education",
        label: "Highest Education",
        type: "single",
        layout: "dropdown",
        icon: "school-outline",
        searchable: true,
        artifactKey: "education",
        options: EDUCATION,
      },
      {
        key: "employedIn",
        label: "Employed In",
        type: "single",
        layout: "dropdown",
        icon: "briefcase-outline",
        artifactKey: "employment-types",
        options: EMPLOYMENT,
      },
      {
        key: "occupation",
        label: "Occupation",
        type: "text",
        icon: "hammer-outline",
        placeholder: "e.g. Software Engg.",
      },
      {
        key: "annualIncome",
        label: "Annual Income (Rs)",
        type: "single",
        layout: "dropdown",
        icon: "cash-outline",
        artifactKey: "annual-incomes",
        options: INCOMES,
      },
      {
        key: "workLocation",
        label: "Work Location",
        type: "text",
        icon: "location-outline",
        placeholder: "e.g. Hyderabad",
      },
      {
        key: "workCity",
        label: "City",
        type: "single",
        layout: "dropdown",
        searchable: true,
        artifactKey: "cities",
        options: CITIES,
      },
      {
        key: "workState",
        label: "State",
        type: "single",
        layout: "dropdown",
        searchable: true,
        artifactKey: "states",
        options: INDIAN_STATES,
      },
    ],
  },
  {
    id: "photos",
    icon: "images-outline",
    title: "Photos",
    subtitle: "Great choice! The more photos you have, the better.",
    kind: "photos",
    fields: [],
  },
  {
    id: "preferences",
    icon: "options-outline",
    title: "Partner Preferences",
    subtitle: "Help us narrow down the people you meet.",
    fields: [
      {
        key: "prefAgeFrom",
        label: "Preferred age from",
        type: "single",
        layout: "dropdown",
        icon: "calendar-outline",
        searchable: true,
        options: AGES,
      },
      {
        key: "prefAgeTo",
        label: "Preferred age to",
        type: "single",
        layout: "dropdown",
        icon: "calendar-outline",
        searchable: true,
        options: AGES,
      },
      {
        key: "prefCity",
        label: "Preferred city",
        type: "single",
        layout: "dropdown",
        icon: "location-outline",
        searchable: true,
        artifactKey: "cities",
        options: CITIES,
      },
      {
        key: "prefEmployedIn",
        label: "Preferred employment",
        type: "single",
        layout: "dropdown",
        searchable: true,
        artifactKey: "employment-types",
        options: EMPLOYMENT,
      },
      {
        key: "prefMaritalStatus",
        label: "Preferred marital status",
        type: "single",
        layout: "dropdown",
        artifactKey: "marital-statuses",
        options: [option("Any"), ...MARITAL_STATUS],
      },
    ],
  },
  {
    id: "review",
    icon: "checkmark-circle-outline",
    title: "Review & Save",
    subtitle: "Check everything looks right before you save your profile.",
    kind: "review",
    fields: [],
  },
];
