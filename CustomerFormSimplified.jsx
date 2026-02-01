import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Grid,
  Typography,
  FormControl,
  FormControlLabel,
  FormLabel,
  FormHelperText,
  InputLabel,
  Select,
  MenuItem,
  Radio,
  RadioGroup,
  Checkbox,
  Button,
  Alert,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  TextField,
  InputAdornment,
  Tabs,
  Tab,
} from '@mui/material';
import { useForm, Controller, useFieldArray, FormProvider, get } from 'react-hook-form';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import ViewModuleIcon from '@mui/icons-material/ViewModule';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';

// ============================================================================
// MOCK DATA - Simulates data that would normally come from API/Redux
// ============================================================================

const MOCK_MEAL_PLANS = [
  {
    id: 'mp1',
    name: 'Basic Vegetarian Plan',
    price: 12.99,
    items: [
      { id: 'item1', name: 'Dal Tadka', quantity: 1 },
      { id: 'item2', name: 'Roti (4 pcs)', quantity: 1 },
      { id: 'item3', name: 'Rice', quantity: 1 },
    ],
    days: { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 0, 6: 0 }, // Mon-Fri
  },
  {
    id: 'mp2',
    name: 'Premium Non-Veg Plan',
    price: 18.99,
    items: [
      { id: 'item4', name: 'Butter Chicken', quantity: 1 },
      { id: 'item5', name: 'Naan (3 pcs)', quantity: 1 },
      { id: 'item6', name: 'Jeera Rice', quantity: 1 },
      { id: 'item7', name: 'Salad', quantity: 1 },
    ],
    days: { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 0 }, // Mon-Sat
  },
  {
    id: 'mp3',
    name: 'Keto Special',
    price: 22.99,
    items: [
      { id: 'item8', name: 'Grilled Chicken', quantity: 1 },
      { id: 'item9', name: 'Cauliflower Rice', quantity: 1 },
      { id: 'item10', name: 'Avocado Salad', quantity: 1 },
    ],
    days: { 0: 1, 1: 0, 2: 1, 3: 0, 4: 1, 5: 0, 6: 0 }, // Mon, Wed, Fri
  },
];

const MOCK_ROUTES = [
  { id: 'route1', name: 'Downtown Route', driver: { firstName: 'John' }, subscriberCount: 25 },
  { id: 'route2', name: 'Suburban East', driver: { firstName: 'Sarah' }, subscriberCount: 18 },
  { id: 'route3', name: 'Westside Loop', driver: { firstName: 'Mike' }, subscriberCount: 32 },
];

const MOCK_SETTINGS = {
  currency: '$',
  deliveryDays: { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 0, 6: 0 },
};

// ============================================================================
// CONSTANTS
// ============================================================================

const DELIVERY_METHOD = {
  HOME_DELIVERY: 'homeDelivery',
  PICK_UP: 'pickUp',
};

const SUBSCRIPTION = {
  TYPE: {
    SCHEDULED: {
      LABEL: 'Scheduled',
      KEY: 'scheduled',
      OPTIONS: {
        WEEKLY: 'Weekly',
        BIWEEKLY: 'Bi-Weekly',
        MONTHLY: 'Monthly',
        CUSTOM: 'Custom',
        SINGLE: 'Single',
      },
      CUSTOM_OPTIONS: {
        BY_END_DATE: 'By End Date',
        BY_DELIVERIES: 'By Deliveries',
      },
    },
    ON_DEMAND: {
      LABEL: 'On Demand',
      KEY: 'onDemand',
      OPTIONS: {
        WITH_END_DATE: 'withEndDate',
        WITHOUT_END_DATE: 'withoutEndDate',
      },
    },
  },
};

const PAYMENT_STATUS = {
  PAID: 'paid',
  UNPAID: 'unpaid',
  PARTIALLY_PAID: 'partiallyPaid',
};

const PAYMENT_MODE = {
  CASH: 'Cash',
  BANK_TRANSFER: 'Bank Transfer',
  CHEQUE: 'Cheque',
  E_TRANSFER: 'E-Transfer',
};

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

const capitalizeFirstLetter = (string) => {
  if (!string) return '';
  return string.charAt(0).toUpperCase() + string.slice(1);
};

const formatDate = (date) => {
  if (!date) return '';
  const d = new Date(date);
  return d.toISOString().split('T')[0];
};

const addDays = (date, days) => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

const calculateEndDate = (startDate, planType, planCount, deliveryDays) => {
  if (!startDate || !planType || !planCount) return null;
  
  const start = new Date(startDate);
  let daysToAdd = 0;
  
  switch (planType) {
    case SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS.WEEKLY:
      daysToAdd = planCount * 7;
      break;
    case SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS.BIWEEKLY:
      daysToAdd = planCount * 14;
      break;
    case SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS.MONTHLY:
      daysToAdd = planCount * 30;
      break;
    default:
      return null;
  }
  
  return addDays(start, daysToAdd - 1);
};

const calculateTotalDeliveries = (startDate, endDate, deliveryDays) => {
  if (!startDate || !endDate || !deliveryDays) return 0;
  
  const start = new Date(startDate);
  const end = new Date(endDate);
  let count = 0;
  
  const current = new Date(start);
  while (current <= end) {
    const dayOfWeek = current.getDay();
    if (deliveryDays[dayOfWeek] > 0) {
      count += deliveryDays[dayOfWeek];
    }
    current.setDate(current.getDate() + 1);
  }
  
  return count;
};

const getAggregatedDeliveryDays = (mealPlans) => {
  const aggregated = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  
  if (!mealPlans || !mealPlans.length) return aggregated;
  
  mealPlans.forEach(plan => {
    if (plan?.days) {
      Object.keys(plan.days).forEach(day => {
        aggregated[day] = Math.max(aggregated[day], plan.days[day] || 0);
      });
    }
  });
  
  return aggregated;
};

// ============================================================================
// SUBCOMPONENTS
// ============================================================================

// Text field component using MUI TextField (matches production app)
const BaseTextField = ({ 
  id, 
  name, 
  label, 
  errors, 
  validate, 
  required = true, 
  disabled = false,
  type = 'text',
  multiline = false,
  rows = 1,
  helperText = '',
  startAdornment = null,
  onChange,
  value,
}) => {
  // Use react-hook-form's get helper for nested paths like 'customer.firstName'
  const error = get(errors, name);
  
  return (
    <TextField
      fullWidth
      id={id}
      name={name}
      label={label}
      required={required}
      disabled={disabled}
      type={type}
      multiline={multiline}
      rows={rows}
      value={value || ''}
      onChange={onChange}
      error={!!error}
      helperText={error?.message || helperText}
      slotProps={{
        inputLabel: { shrink: true },
        input: {
          startAdornment: startAdornment ? (
            <InputAdornment position="start">{startAdornment}</InputAdornment>
          ) : null,
        },
      }}
      {...validate}
    />
  );
};

// Date picker component using MUI TextField type="date"
const SimpleDatePicker = ({ 
  id, 
  name, 
  label, 
  value, 
  onChange, 
  disabled = false, 
  required = false,
  errors,
  helperText = '',
}) => {
  const error = get(errors, name);
  
  return (
    <TextField
      fullWidth
      id={id}
      name={name}
      label={label}
      type="date"
      required={required}
      disabled={disabled}
      value={value ? formatDate(value) : ''}
      onChange={(e) => onChange(e.target.value ? new Date(e.target.value) : null)}
      error={!!error}
      helperText={error?.message || helperText}
      slotProps={{
        inputLabel: { 
          shrink: true,
          sx: { backgroundColor: 'white', px: 0.5 },
        },
      }}
    />
  );
};

// Toggle days component for meal delivery days
const ToggleDays = ({ field, disabled = false }) => {
  const handleDayChange = (dayIndex) => {
    if (disabled) return;
    const newDays = { ...field.value };
    newDays[dayIndex] = newDays[dayIndex] ? 0 : 1;
    field.onChange(newDays);
  };

  return (
    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', justifyContent: 'center' }}>
      {DAY_LABELS.map((day, index) => (
        <Button
          key={day}
          variant={field.value?.[index] ? 'contained' : 'outlined'}
          size="small"
          disabled={disabled}
          onClick={() => handleDayChange(index)}
          sx={{
            minWidth: 45,
            backgroundColor: field.value?.[index] ? '#008080' : 'transparent',
            borderColor: '#008080',
            color: field.value?.[index] ? 'white' : '#008080',
            '&:hover': {
              backgroundColor: field.value?.[index] ? '#006666' : 'rgba(0,128,128,0.1)',
              borderColor: '#008080',
            },
          }}
        >
          {day}
        </Button>
      ))}
    </Box>
  );
};

// Phone input component (simplified)
const PhoneInput = ({ value, onChange, errors }) => {
  const [countryCode, setCountryCode] = useState('+1');
  const [number, setNumber] = useState('');

  useEffect(() => {
    if (value) {
      const parts = value.split(' ');
      if (parts.length >= 2) {
        setCountryCode(parts[0]);
        setNumber(parts.slice(1).join(' '));
      }
    }
  }, []);

  const handleChange = (code, num) => {
    onChange(`${code} ${num}`);
  };

  return (
    <Box sx={{ display: 'flex', gap: 1 }}>
      <Select
        size="medium"
        value={countryCode}
        onChange={(e) => {
          setCountryCode(e.target.value);
          handleChange(e.target.value, number);
        }}
        sx={{ width: 100 }}
      >
        <MenuItem value="+1">+1</MenuItem>
        <MenuItem value="+91">+91</MenuItem>
        <MenuItem value="+44">+44</MenuItem>
      </Select>
      <TextField
        fullWidth
        type="tel"
        label="Phone Number"
        value={number}
        onChange={(e) => {
          setNumber(e.target.value);
          handleChange(countryCode, e.target.value);
        }}
        slotProps={{
          inputLabel: { shrink: true },
        }}
      />
    </Box>
  );
};

// ============================================================================
// TabPanel Component - Helper for tabbed modern view
// Displays content only when the active tab index matches the provided index
// Props: children (content to display), value (current active tab), index (this panel's index)
// ============================================================================
function TabPanel({ children, value, index }) {
  // Keep children mounted but visually hide inactive panels so react-hook-form
  // controllers remain registered and validation runs on submit.
  const isActive = value === index;
  return (
    <div
      role="tabpanel"
      aria-hidden={!isActive}
      style={{ width: '100%', display: isActive ? 'block' : 'none' }}
    >
      <Box sx={{ p: 3 }}>
        {children}
      </Box>
    </div>
  );
}

// ============================================================================
// Tab Validation Map Function
// ============================================================================
// Purpose: Checks which tabs have validation errors
// Returns: Object with tab indices as keys (0-4) and boolean values indicating validity
// Usage: Used to display red warning icons on tabs that have unfilled/invalid fields
// Note: No validation blocking - users can freely navigate between tabs
// ============================================================================
const getTabValidationMap = (errors) => {
  return {
    0: !errors.customer,                              // Personal Details tab - checks customer errors
    1: !errors.mealPlans,                             // Meal Plan Details tab - checks meal plan errors
    2: !errors.plan && !errors.startDate,             // Subscription Details tab - checks plan and date errors
    3: !errors.payment,                               // Payment Details tab - checks payment errors
    4: !errors.packingInstructions                    // Instructions tab - checks instructions errors
  };
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export default function CustomerFormSimplified() {
  // Form setup with react-hook-form
  const methods = useForm({
    defaultValues: {
      customer: {
        firstName: '',
        lastName: '',
        phoneNumber: { number: '', countryCode: '+1', completeNumber: '' },
        email: '',
        address: { description: '' },
        unit: '',
        dateOfBirth: null,
      },
      mealPlans: [
        {
          id: null,
          name: '',
          items: [],
          days: MOCK_SETTINGS.deliveryDays,
        },
      ],
      plan: {
        category: SUBSCRIPTION.TYPE.SCHEDULED.LABEL,
        type: SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS.WEEKLY,
        count: 4,
        totalDeliveries: 0,
      },
      customPlanType: SUBSCRIPTION.TYPE.SCHEDULED.CUSTOM_OPTIONS.BY_END_DATE,
      startDate: new Date(),
      endDate: null,
      isTrial: false,
      shipping: DELIVERY_METHOD.HOME_DELIVERY,
      route: null,
      deliveryInstructions: '',
      payment: {
        status: PAYMENT_STATUS.UNPAID,
        amount: 0,
        paidAmount: 0,
        mode: PAYMENT_MODE.CASH,
        date: null,
        referenceId: '',
        taxPercent: 0,
        totalAmount: 0,
      },
      packingInstructions: '',
      adminNotes: '',
    },
    mode: 'onChange',
    reValidateMode: 'onSubmit', // Always revalidate all fields on submit
  });

  const { register, control, setValue, watch, getValues, formState: { errors }, handleSubmit } = methods;

  // Field array for meal plans
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'mealPlans',
  });

  // State
  const [systemCalculatedPrice, setSystemCalculatedPrice] = useState(0);
  const [viewMode, setViewMode] = useState(() => {
    const saved = window.sessionStorage.getItem("subscriptionFormViewMode");
    return saved === "modern" ? "modern" : "classic"; // Default: Classic
  });
  const [activeTab, setActiveTab] = useState(0);

  // Watch values for reactive updates
  const mealPlans = watch('mealPlans');
  const planType = watch('plan.type');
  const planCategory = watch('plan.category');
  const planCount = watch('plan.count');
  const startDate = watch('startDate');
  const customPlanType = watch('customPlanType');
  const planAmount = watch('payment.amount');
  const planTaxPercent = watch('payment.taxPercent');

  // Aggregate delivery days from all meal plans
  const aggregatedDeliveryDays = useMemo(() => {
    return getAggregatedDeliveryDays(mealPlans);
  }, [JSON.stringify(mealPlans?.map(mp => mp?.days))]);

  // ============================================================================
  // EFFECTS - These should remain functional after the UI transformation
  // ============================================================================

  // Effect: Calculate end date based on plan type and count
  useEffect(() => {
    if (planCategory !== SUBSCRIPTION.TYPE.SCHEDULED.LABEL) return;
    if (planType === SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS.CUSTOM) return;
    if (planType === SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS.SINGLE) {
      // Single delivery - end date same as start date
      if (startDate) {
        setValue('endDate', startDate);
        setValue('plan.totalDeliveries', 1);
      }
      return;
    }

    const endDate = calculateEndDate(startDate, planType, planCount, aggregatedDeliveryDays);
    if (endDate) {
      setValue('endDate', endDate);
      
      // Calculate total deliveries
      const totalDeliveries = calculateTotalDeliveries(startDate, endDate, aggregatedDeliveryDays);
      setValue('plan.totalDeliveries', totalDeliveries);
    }
  }, [planCategory, planType, startDate, planCount, aggregatedDeliveryDays, setValue]);

  // Effect: Calculate system price based on meal plans and deliveries
  useEffect(() => {
    const totalDeliveries = getValues('plan.totalDeliveries');
    if (!mealPlans || !totalDeliveries) {
      setSystemCalculatedPrice(0);
      return;
    }

    let totalPrice = 0;
    mealPlans.forEach(plan => {
      if (plan?.id) {
        const mealPlanData = MOCK_MEAL_PLANS.find(mp => mp.id === plan.id);
        if (mealPlanData) {
          // Calculate deliveries per week for this plan
          const daysPerWeek = Object.values(plan.days || {}).reduce((sum, val) => sum + val, 0);
          const pricePerDelivery = mealPlanData.price;
          totalPrice += pricePerDelivery * totalDeliveries;
        }
      }
    });

    setSystemCalculatedPrice(totalPrice);
  }, [mealPlans, watch('plan.totalDeliveries')]);

  // Effect: Calculate total amount with tax
  useEffect(() => {
    if (planAmount && planTaxPercent >= 0) {
      const taxAmount = (planAmount * planTaxPercent) / 100;
      const totalAmount = parseFloat(planAmount) + taxAmount;
      setValue('payment.totalAmount', totalAmount);
    }
  }, [planAmount, planTaxPercent, setValue]);

  // Form submission handler with validation check
  const onSubmit = (data) => {
    // ============================================================================
    // Additional Safety Check: Validate all sections before submission in Modern View
    // ============================================================================
    if (viewMode === "modern") {
      // Get all current form errors
      const currentErrors = methods.formState.errors;
      const tabValidationMap = getTabValidationMap(currentErrors);
      
      // Check if any tab has errors
      let hasErrors = false;
      let firstErrorTabIndex = -1;
      
      for (let tabIndex = 0; tabIndex < 5; tabIndex++) {
        if (!tabValidationMap[tabIndex]) {
          hasErrors = true;
          if (firstErrorTabIndex === -1) {
            firstErrorTabIndex = tabIndex;
          }
        }
      }
      
      // If errors found, switch to first error tab and show alert
      if (hasErrors && firstErrorTabIndex !== -1) {
        setActiveTab(firstErrorTabIndex);
        const tabNames = ['Personal Details', 'Meal Plans', 'Subscription', 'Payment', 'Instructions'];
        alert(`❌ Form submission blocked!\n\nPlease complete all required fields in the "${tabNames[firstErrorTabIndex]}" tab before submitting.\n\nError details logged to console.`);
        console.log('Form has validation errors. Cannot submit.');
        return; // Prevent submission
      }
    }
    
    // If all validations passed, proceed with submission
    
    console.log('Form submitted:', data);
    alert('✅ Form submitted successfully! Check console for data.');
    
  };

  // ============================================================================
  // Form Error Handler with Tab Navigation (Modern View)
  // ============================================================================
  // Purpose: Handle form validation errors intelligently
  // Features:
  // - Identifies which tabs contain errors using getTabValidationMap
  // - In MODERN VIEW: Prevents submission, switches to first error tab, shows alert
  // - In CLASSIC VIEW: Scrolls to first error field normally
  // - Shows console logs for debugging which fields have errors
  // - Visual indicators (red warning icons) are already shown on error tabs
  // ============================================================================
  const onError = (errors) => {
    console.log('Form errors:', errors);
    
    // IF IN MODERN VIEW: Prevent submission and navigate to first tab with errors
    if (viewMode === "modern") {
      const tabValidationMap = getTabValidationMap(errors);
      let firstErrorTab = -1;
      
      // Find the first tab that has errors (validation failed = false)
      for (let tabIndex = 0; tabIndex < 5; tabIndex++) {
        if (!tabValidationMap[tabIndex]) {
          firstErrorTab = tabIndex;
          break;
        }
      }
      
      if (firstErrorTab !== -1) {
        // Switch to first error tab
        setActiveTab(firstErrorTab);
        console.log(`Validation errors found in tab ${firstErrorTab}. Switching to that tab.`);
        
        // Show error alert
        const tabNames = ['Personal Details', 'Meal Plans', 'Subscription', 'Payment', 'Instructions'];
        alert(`❌ Form submission blocked!\n\nPlease complete all required fields in the "${tabNames[firstErrorTab]}" tab before submitting.\n\nError details logged to console.`);
        return false; // Explicitly prevent submission
      }
    }
    
    // CLASSIC VIEW OR NO TABS: Focus on first error field and scroll
    const firstErrorKey = Object.keys(errors)[0];
    if (firstErrorKey) {
      // Handle nested errors like customer.firstName
      const getFirstErrorPath = (obj, path = '') => {
        for (const key in obj) {
          const currentPath = path ? `${path}.${key}` : key;
          if (obj[key]?.message) {
            return currentPath;
          }
          if (typeof obj[key] === 'object' && !obj[key]?.message) {
            const nestedPath = getFirstErrorPath(obj[key], currentPath);
            if (nestedPath) return nestedPath;
          }
        }
        return null;
      };
      
      const errorPath = getFirstErrorPath(errors);
      if (errorPath) {
        const element = document.querySelector(`[name="${errorPath}"]`) || 
                        document.getElementById(errorPath) ||
                        document.getElementById(errorPath.split('.').pop());
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
          element.focus();
        }
      }
    }
    
    return false; // Prevent submission on any error
  };

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <FormProvider {...methods}>
      <Box 
        component="form" 
        onSubmit={handleSubmit(onSubmit, onError)}
        sx={{ 
          maxWidth: 900, 
          mx: 'auto', 
          p: 3,
          pb: 12,
        }}
      >
        <Typography variant="h4" sx={{ mb: 3, fontWeight: 'bold', color: '#008080' }}>
          New Subscription
        </Typography>

        {/* View Toggle Switch */}
        <Box sx={{ mb: 3 }}>
          <ToggleButtonGroup value={viewMode} exclusive onChange={(e, newMode) => {
            if (newMode !== null) {
              setViewMode(newMode);
              window.sessionStorage.setItem("subscriptionFormViewMode", newMode);
            }
          }}>
            <ToggleButton value="classic">Classic View</ToggleButton>
            <ToggleButton value="modern">
              <ViewModuleIcon /> Modern View
            </ToggleButton>
          </ToggleButtonGroup>
        </Box>

        {/* ================================================================ */}
        {/* CLASSIC VIEW - Preserves original form layout with all 5 sections */}
        {/* ================================================================ */}
        {viewMode === "classic" && (
        <Grid container spacing={3}>
          {/* ================================================================ */}
          {/* SECTION 1: Personal Details */}
          {/* ================================================================ */}
          <Grid item xs={12}>
            <Box sx={{
              p: 3,
              backgroundColor: 'white',
              borderRadius: '20px',
              border: '1px solid #E0E0E0',
            }}>
              <Typography variant="h6" sx={{ mb: 2 }}>Personal Details</Typography>
              
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6} md={3}>
                  <Controller
                    name="customer.firstName"
                    control={control}
                    rules={{
                      required: 'First name is required',
                      maxLength: { value: 500, message: 'Max 500 characters' },
                    }}
                    render={({ field }) => (
                      <BaseTextField
                        id="firstName"
                        name="customer.firstName"
                        label="First Name"
                        value={field.value}
                        onChange={(e) => field.onChange(capitalizeFirstLetter(e.target.value))}
                        errors={errors}
                        required
                      />
                    )}
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <Controller
                    name="customer.lastName"
                    control={control}
                    rules={{
                      maxLength: { value: 500, message: 'Max 500 characters' },
                    }}
                    render={({ field }) => (
                      <BaseTextField
                        id="lastName"
                        name="customer.lastName"
                        label="Last Name"
                        value={field.value}
                        onChange={(e) => field.onChange(capitalizeFirstLetter(e.target.value))}
                        errors={errors}
                        required={false}
                      />
                    )}
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <Box>
                    <label style={{ display: 'block', marginBottom: 4, fontSize: '0.875rem', color: 'rgba(0,0,0,0.6)' }}>
                      Phone Number
                    </label>
                    <Controller
                      name="customer.phoneNumber.completeNumber"
                      control={control}
                      render={({ field }) => (
                        <PhoneInput
                          value={field.value}
                          onChange={field.onChange}
                          errors={errors}
                        />
                      )}
                    />
                  </Box>
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <Controller
                    name="customer.email"
                    control={control}
                    rules={{
                      pattern: {
                        value: /\S+@\S+\.\S+/,
                        message: 'Invalid email format',
                      },
                    }}
                    render={({ field }) => (
                      <BaseTextField
                        id="email"
                        name="customer.email"
                        label="Email"
                        type="email"
                        value={field.value}
                        onChange={field.onChange}
                        errors={errors}
                        required={false}
                      />
                    )}
                  />
                </Grid>

                <Grid item xs={12} sm={3}>
                  <Controller
                    name="customer.unit"
                    control={control}
                    rules={{
                      maxLength: { value: 500, message: 'Max 500 characters' },
                    }}
                    render={({ field }) => (
                      <BaseTextField
                        id="unit"
                        name="customer.unit"
                        label="Unit"
                        value={field.value}
                        onChange={field.onChange}
                        errors={errors}
                        required={false}
                      />
                    )}
                  />
                </Grid>

                <Grid item xs={12} sm={9}>
                  <Controller
                    name="customer.address.description"
                    control={control}
                    rules={{
                      required: 'Address is required',
                    }}
                    render={({ field }) => (
                      <BaseTextField
                        id="address"
                        name="customer.address.description"
                        label="Address"
                        value={field.value}
                        onChange={field.onChange}
                        errors={errors}
                        required
                        helperText="Enter full street address"
                      />
                    )}
                  />
                </Grid>

                <Grid item xs={12} sm={3}>
                  <Controller
                    name="customer.dateOfBirth"
                    control={control}
                    render={({ field }) => (
                      <SimpleDatePicker
                        id="dateOfBirth"
                        name="customer.dateOfBirth"
                        label="Date of Birth"
                        value={field.value}
                        onChange={field.onChange}
                        errors={errors}
                        required={false}
                      />
                    )}
                  />
                </Grid>
              </Grid>
            </Box>
          </Grid>

          {/* ================================================================ */}
          {/* SECTION 2: Meal Plan Details */}
          {/* ================================================================ */}
          <Grid item xs={12}>
            <Box sx={{
              p: 3,
              backgroundColor: 'white',
              borderRadius: '20px',
              border: '1px solid #E0E0E0',
            }}>
              <Typography variant="h6" sx={{ mb: 2 }}>Meal Plan Details</Typography>

              {fields.map((field, index) => (
                <Box
                  key={field.id}
                  sx={{
                    p: 2,
                    mb: 2,
                    border: '1px solid #E0E0E0',
                    borderRadius: '10px',
                    position: 'relative',
                  }}
                >
                  {fields.length > 1 && (
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                      <Typography variant="subtitle2" fontWeight={500} color="primary">
                        Meal Plan {index + 1}
                      </Typography>
                      <Button
                        size="small"
                        color="error"
                        onClick={() => remove(index)}
                        startIcon={<DeleteIcon />}
                      >
                        Remove
                      </Button>
                    </Box>
                  )}

                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      <Controller
                        name={`mealPlans.${index}`}
                        control={control}
                        rules={{ required: 'Meal plan is required' }}
                        render={({ field: controllerField }) => (
                          <FormControl fullWidth>
                            <InputLabel>Select Meal Plan *</InputLabel>
                            <Select
                              label="Select Meal Plan *"
                              value={controllerField.value?.id || ''}
                              onChange={(e) => {
                                const selectedPlan = MOCK_MEAL_PLANS.find(mp => mp.id === e.target.value);
                                if (selectedPlan) {
                                  controllerField.onChange({
                                    id: selectedPlan.id,
                                    name: selectedPlan.name,
                                    items: selectedPlan.items,
                                    days: selectedPlan.days,
                                  });
                                }
                              }}
                              error={!!errors?.mealPlans?.[index]?.message}
                            >
                              {MOCK_MEAL_PLANS.map((plan) => (
                                <MenuItem key={plan.id} value={plan.id}>
                                  {plan.name} - ${plan.price}/delivery
                                </MenuItem>
                              ))}
                            </Select>
                            {errors?.mealPlans?.[index] && (
                              <FormHelperText error>
                                {errors.mealPlans[index].message}
                              </FormHelperText>
                            )}
                          </FormControl>
                        )}
                      />
                    </Grid>

                    {planCategory !== SUBSCRIPTION.TYPE.ON_DEMAND.LABEL && (
                      <Grid item xs={12}>
                        <Box
                          sx={{
                            border: '1px solid rgba(0,0,0,0.23)',
                            borderRadius: 1,
                            p: 2,
                          }}
                        >
                          <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: 'block' }}>
                            Meals/Day *
                          </Typography>
                          <Controller
                            name={`mealPlans.${index}.days`}
                            control={control}
                            rules={{
                              validate: (value) => {
                                const total = Object.values(value || {}).reduce((sum, v) => sum + v, 0);
                                return total > 0 || 'Select at least one delivery day';
                              },
                            }}
                            render={({ field }) => (
                              <ToggleDays field={field} disabled={false} />
                            )}
                          />
                          {errors?.mealPlans?.[index]?.days && (
                            <FormHelperText error>
                              {errors.mealPlans[index].days.message}
                            </FormHelperText>
                          )}
                        </Box>
                      </Grid>
                    )}
                  </Grid>
                </Box>
              ))}

              <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button
                  variant="outlined"
                  startIcon={<AddIcon />}
                  onClick={() => append({
                    id: null,
                    name: '',
                    items: [],
                    days: MOCK_SETTINGS.deliveryDays,
                  })}
                  sx={{
                    borderColor: '#008080',
                    color: '#008080',
                    '&:hover': {
                      borderColor: '#006666',
                      backgroundColor: 'rgba(0,128,128,0.04)',
                    },
                  }}
                >
                  Add Meal Plan
                </Button>
              </Box>
            </Box>
          </Grid>

          {/* ================================================================ */}
          {/* SECTION 3: Subscription Details */}
          {/* ================================================================ */}
          <Grid item xs={12}>
            <Box sx={{
              p: 3,
              backgroundColor: 'white',
              borderRadius: '20px',
              border: '1px solid #E0E0E0',
            }}>
              <Typography variant="h6" sx={{ mb: 2 }}>Subscription Details</Typography>

              <Grid container spacing={3}>
                <Grid item xs={12} sm={6} md={3}>
                  <Controller
                    name="plan.category"
                    control={control}
                    rules={{ required: 'Category is required' }}
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>Subscription Category *</InputLabel>
                        <Select
                          label="Subscription Category *"
                          value={field.value}
                          onChange={(e) => {
                            field.onChange(e.target.value);
                            // Reset type when category changes
                            if (e.target.value === SUBSCRIPTION.TYPE.SCHEDULED.LABEL) {
                              setValue('plan.type', SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS.WEEKLY);
                            } else {
                              setValue('plan.type', SUBSCRIPTION.TYPE.ON_DEMAND.OPTIONS.WITHOUT_END_DATE);
                            }
                          }}
                        >
                          <MenuItem value={SUBSCRIPTION.TYPE.SCHEDULED.LABEL}>Scheduled</MenuItem>
                          <MenuItem value={SUBSCRIPTION.TYPE.ON_DEMAND.LABEL}>On Demand</MenuItem>
                        </Select>
                      </FormControl>
                    )}
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <Controller
                    name="plan.type"
                    control={control}
                    rules={{ required: 'Plan type is required' }}
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>Plan Type *</InputLabel>
                        <Select
                          label="Plan Type *"
                          value={field.value}
                          onChange={field.onChange}
                        >
                          {planCategory === SUBSCRIPTION.TYPE.SCHEDULED.LABEL ? (
                            Object.values(SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS).map((option) => (
                              <MenuItem key={option} value={option}>{option}</MenuItem>
                            ))
                          ) : (
                            <>
                              <MenuItem value={SUBSCRIPTION.TYPE.ON_DEMAND.OPTIONS.WITH_END_DATE}>
                                With End Date
                              </MenuItem>
                              <MenuItem value={SUBSCRIPTION.TYPE.ON_DEMAND.OPTIONS.WITHOUT_END_DATE}>
                                Without End Date
                              </MenuItem>
                            </>
                          )}
                        </Select>
                      </FormControl>
                    )}
                  />
                </Grid>

                {planType !== SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS.CUSTOM &&
                  planType !== SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS.SINGLE &&
                  planCategory !== SUBSCRIPTION.TYPE.ON_DEMAND.LABEL && (
                    <Grid item xs={12} sm={6} md={3}>
                      <Controller
                        name="plan.count"
                        control={control}
                        rules={{
                          required: 'Count is required',
                          min: { value: 1, message: 'Must be at least 1' },
                        }}
                        render={({ field }) => (
                          <BaseTextField
                            id="planCount"
                            name="plan.count"
                            label={`Total ${planType === SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS.WEEKLY ? 'Weeks' : planType === SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS.BIWEEKLY ? 'Bi-Weeks' : 'Months'}`}
                            type="number"
                            value={field.value}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                            errors={errors}
                          />
                        )}
                      />
                    </Grid>
                  )}

                {planType === SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS.CUSTOM &&
                  planCategory === SUBSCRIPTION.TYPE.SCHEDULED.LABEL && (
                    <Grid item xs={12} sm={6} md={3}>
                      <Controller
                        name="customPlanType"
                        control={control}
                        render={({ field }) => (
                          <ToggleButtonGroup
                            fullWidth
                            size="small"
                            value={field.value}
                            exclusive
                            onChange={(e, val) => val && field.onChange(val)}
                          >
                            {Object.values(SUBSCRIPTION.TYPE.SCHEDULED.CUSTOM_OPTIONS).map((option) => (
                              <ToggleButton
                                key={option}
                                value={option}
                                sx={{
                                  '&.Mui-selected': {
                                    backgroundColor: '#008080',
                                    color: 'white',
                                    '&:hover': { backgroundColor: '#006666' },
                                  },
                                }}
                              >
                                {option}
                              </ToggleButton>
                            ))}
                          </ToggleButtonGroup>
                        )}
                      />
                    </Grid>
                  )}

                {planCategory === SUBSCRIPTION.TYPE.SCHEDULED.LABEL && (
                  <Grid item xs={12} sm={6} md={3}>
                    <Controller
                      name="isTrial"
                      control={control}
                      render={({ field }) => (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <FormControlLabel
                            control={
                              <Checkbox
                                checked={field.value || false}
                                onChange={field.onChange}
                                sx={{
                                  color: '#008080',
                                  '&.Mui-checked': { color: '#008080' },
                                }}
                              />
                            }
                            label="Mark as Trial"
                          />
                          {field.value && (
                            <Tooltip title="Trial subscriptions won't auto-renew">
                              <WarningAmberIcon sx={{ color: 'warning.main', fontSize: 20 }} />
                            </Tooltip>
                          )}
                        </Box>
                      )}
                    />
                  </Grid>
                )}

                <Grid item xs={12} sm={6} md={3}>
                  <Controller
                    name="startDate"
                    control={control}
                    rules={{ required: 'Start date is required' }}
                    render={({ field }) => (
                      <SimpleDatePicker
                        id="startDate"
                        name="startDate"
                        label="Start Date"
                        value={field.value}
                        onChange={field.onChange}
                        errors={errors}
                        required
                      />
                    )}
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <Controller
                    name="endDate"
                    control={control}
                    rules={{
                      required: planType === SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS.CUSTOM ||
                        planType === SUBSCRIPTION.TYPE.ON_DEMAND.OPTIONS.WITH_END_DATE
                        ? 'End date is required'
                        : false,
                    }}
                    render={({ field }) => (
                      <SimpleDatePicker
                        id="endDate"
                        name="endDate"
                        label="End Date"
                        value={field.value}
                        onChange={field.onChange}
                        disabled={
                          customPlanType === SUBSCRIPTION.TYPE.SCHEDULED.CUSTOM_OPTIONS.BY_DELIVERIES ||
                          (planType !== SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS.CUSTOM &&
                            planType !== SUBSCRIPTION.TYPE.ON_DEMAND.OPTIONS.WITH_END_DATE)
                        }
                        errors={errors}
                        required={
                          planType === SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS.CUSTOM ||
                          planType === SUBSCRIPTION.TYPE.ON_DEMAND.OPTIONS.WITH_END_DATE
                        }
                      />
                    )}
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <Controller
                    name="plan.totalDeliveries"
                    control={control}
                    rules={{
                      required: 'Total deliveries is required',
                      min: { value: 0, message: 'Must be 0 or more' },
                    }}
                    render={({ field }) => (
                      <BaseTextField
                        id="totalDeliveries"
                        name="plan.totalDeliveries"
                        label="Total Deliveries"
                        type="number"
                        value={field.value}
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        disabled={
                          customPlanType === SUBSCRIPTION.TYPE.SCHEDULED.CUSTOM_OPTIONS.BY_END_DATE ||
                          (planType !== SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS.CUSTOM &&
                            planType !== SUBSCRIPTION.TYPE.ON_DEMAND.OPTIONS.WITHOUT_END_DATE &&
                            planType !== SUBSCRIPTION.TYPE.ON_DEMAND.OPTIONS.WITH_END_DATE)
                        }
                        errors={errors}
                      />
                    )}
                  />
                </Grid>
              </Grid>
            </Box>
          </Grid>

          {/* ================================================================ */}
          {/* SECTION 4: Payment Details */}
          {/* ================================================================ */}
          <Grid item xs={12}>
            <Box sx={{
              p: 3,
              backgroundColor: 'white',
              borderRadius: '20px',
              border: '1px solid #E0E0E0',
            }}>
              <Typography variant="h6" sx={{ mb: 2 }}>Payment Details</Typography>

              <Grid container spacing={3}>
                <Grid item xs={12} sm={6} md={3}>
                  <Controller
                    name="payment.status"
                    control={control}
                    rules={{ required: 'Payment status is required' }}
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>Payment Status *</InputLabel>
                        <Select
                          label="Payment Status *"
                          value={field.value}
                          onChange={field.onChange}
                        >
                          <MenuItem value={PAYMENT_STATUS.PAID}>Paid</MenuItem>
                          <MenuItem value={PAYMENT_STATUS.UNPAID}>Unpaid</MenuItem>
                          <MenuItem value={PAYMENT_STATUS.PARTIALLY_PAID}>Partially Paid</MenuItem>
                        </Select>
                      </FormControl>
                    )}
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <Controller
                    name="payment.amount"
                    control={control}
                    rules={{
                      required: 'Amount is required',
                      pattern: { value: /^[0-9]*\.?[0-9]+$/, message: 'Must be a number' },
                    }}
                    render={({ field }) => (
                      <Box>
                        <BaseTextField
                          id="paymentAmount"
                          name="payment.amount"
                          label="Amount"
                          type="number"
                          value={field.value}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          startAdornment={MOCK_SETTINGS.currency}
                          errors={errors}
                          helperText={
                            systemCalculatedPrice > 0 && field.value != systemCalculatedPrice
                              ? `Suggested: ${MOCK_SETTINGS.currency}${systemCalculatedPrice.toFixed(2)}`
                              : ''
                          }
                        />
                        {systemCalculatedPrice > 0 && field.value != systemCalculatedPrice && (
                          <Button
                            size="small"
                            onClick={() => field.onChange(systemCalculatedPrice)}
                            sx={{ mt: 0.5, color: '#008080', textTransform: 'none' }}
                          >
                            Apply suggested price
                          </Button>
                        )}
                      </Box>
                    )}
                  />
                </Grid>

                {watch('payment.status') === PAYMENT_STATUS.PARTIALLY_PAID && (
                  <Grid item xs={12} sm={6} md={3}>
                    <Controller
                      name="payment.paidAmount"
                      control={control}
                      rules={{
                        required: 'Paid amount is required',
                        max: { value: planAmount, message: 'Cannot exceed total amount' },
                      }}
                      render={({ field }) => (
                        <BaseTextField
                          id="paidAmount"
                          name="payment.paidAmount"
                          label="Paid Amount"
                          type="number"
                          value={field.value}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          startAdornment={MOCK_SETTINGS.currency}
                          errors={errors}
                          helperText={
                            field.value
                              ? `Remaining: ${MOCK_SETTINGS.currency}${(planAmount - field.value).toFixed(2)}`
                              : ''
                          }
                        />
                      )}
                    />
                  </Grid>
                )}

                <Grid item xs={12} sm={6} md={3}>
                  <Controller
                    name="payment.date"
                    control={control}
                    render={({ field }) => (
                      <SimpleDatePicker
                        id="paymentDate"
                        name="payment.date"
                        label={watch('payment.status') === PAYMENT_STATUS.PAID ? 'Payment Date' : 'Expected Payment Date'}
                        value={field.value}
                        onChange={field.onChange}
                        errors={errors}
                        required={watch('payment.status') === PAYMENT_STATUS.PAID}
                      />
                    )}
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <Controller
                    name="payment.mode"
                    control={control}
                    rules={{ required: 'Payment mode is required' }}
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>Payment Mode *</InputLabel>
                        <Select
                          label="Payment Mode *"
                          value={field.value}
                          onChange={field.onChange}
                        >
                          {Object.values(PAYMENT_MODE).map((mode) => (
                            <MenuItem key={mode} value={mode}>{mode}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    )}
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={6}>
                  <Controller
                    name="payment.referenceId"
                    control={control}
                    render={({ field }) => (
                      <BaseTextField
                        id="referenceId"
                        name="payment.referenceId"
                        label="Reference ID"
                        value={field.value}
                        onChange={field.onChange}
                        errors={errors}
                        required={false}
                      />
                    )}
                  />
                </Grid>
              </Grid>
            </Box>
          </Grid>

          {/* ================================================================ */}
          {/* SECTION 5: Instructions */}
          {/* ================================================================ */}
          <Grid item xs={12}>
            <Box sx={{
              p: 3,
              backgroundColor: 'white',
              borderRadius: '20px',
              border: '1px solid #E0E0E0',
            }}>
              <Typography variant="h6" sx={{ mb: 2 }}>Instructions</Typography>

              <Grid container spacing={3}>
                <Grid item xs={12} sm={6}>
                  <Controller
                    name="packingInstructions"
                    control={control}
                    rules={{
                      maxLength: { value: 5000, message: 'Max 5000 characters' },
                    }}
                    render={({ field }) => (
                      <BaseTextField
                        id="packingInstructions"
                        name="packingInstructions"
                        label="Packing Team Instructions"
                        multiline
                        rows={5}
                        value={field.value}
                        onChange={field.onChange}
                        errors={errors}
                        required={false}
                      />
                    )}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Controller
                    name="adminNotes"
                    control={control}
                    rules={{
                      maxLength: { value: 5000, message: 'Max 5000 characters' },
                    }}
                    render={({ field }) => (
                      <BaseTextField
                        id="adminNotes"
                        name="adminNotes"
                        label="Notes"
                        multiline
                        rows={5}
                        value={field.value}
                        onChange={field.onChange}
                        errors={errors}
                        required={false}
                      />
                    )}
                  />
                </Grid>
              </Grid>
            </Box>
          </Grid>
        </Grid>
        )}

        {/* ================================================================ */}
        {/* END OF CLASSIC VIEW */}
        {/* ================================================================ */}

        {/* ================================================================ */}
        {/* MODERN VIEW - Tabbed interface with validation indicators */}
        {/* Shows one section per tab with error warnings for each tab */}
        {/* Features: */}
        {/* - 5 organized tabs for easier form navigation on smaller screens */}
        {/* - Real-time validation error indicators on tabs (red warning icon) */}
        {/* - SessionStorage persistence: user's view preference is saved */}
        {/* - Same form data as classic view - just different presentation */}
        {/* ================================================================ */}
        {viewMode === "modern" && (
          <Box sx={{ 
            backgroundColor: 'white',
            borderRadius: '20px',
            border: '1px solid #E0E0E0',
            mt: 2,
          }}>
            {/* Tab Navigation */}
            <Tabs 
              value={activeTab} 
              onChange={(_, val) => setActiveTab(val)}
              sx={{ borderBottom: '1px solid #E0E0E0' }}
              indicatorColor="primary"
              textColor="primary"
              variant="fullWidth"
            >
              <Tab 
                label="Personal" 
                icon={errors.customer ? <WarningAmberIcon color="error" /> : null}
                iconPosition="end"
              />
              <Tab 
                label="Meal Plans" 
                icon={errors.mealPlans ? <WarningAmberIcon color="error" /> : null}
                iconPosition="end"
              />
              <Tab 
                label="Subscription" 
                icon={errors.plan || errors.startDate || errors.endDate ? <WarningAmberIcon color="error" /> : null}
                iconPosition="end"
              />
              <Tab 
                label="Payment" 
                icon={errors.payment ? <WarningAmberIcon color="error" /> : null}
                iconPosition="end"
              />
              <Tab 
                label="Instructions" 
                icon={errors.packingInstructions || errors.adminNotes ? <WarningAmberIcon color="error" /> : null}
                iconPosition="end"
              />
            </Tabs>

            {/* Tab Panel - Personal Details */}
            <TabPanel value={activeTab} index={0}>
              <Typography variant="h6" sx={{ mb: 3 }}>Personal Details</Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6} md={3}>
                  <Controller
                    name="customer.firstName"
                    control={control}
                    rules={{
                      required: { value: true, message: 'First name is required' },
                      maxLength: { value: 50, message: 'Max 50 characters' },
                    }}
                    render={({ field }) => (
                      <BaseTextField
                        id="firstName"
                        name="firstName"
                        label="First Name"
                        value={field.value}
                        onChange={field.onChange}
                        errors={errors}
                        required={true}
                      />
                    )}
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <Controller
                    name="customer.lastName"
                    control={control}
                    rules={{
                      required: { value: true, message: 'Last name is required' },
                      maxLength: { value: 50, message: 'Max 50 characters' },
                    }}
                    render={({ field }) => (
                      <BaseTextField
                        id="lastName"
                        name="lastName"
                        label="Last Name"
                        value={field.value}
                        onChange={field.onChange}
                        errors={errors}
                        required={true}
                      />
                    )}
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <Controller
                    name="customer.email"
                    control={control}
                    rules={{
                      required: { value: true, message: 'Email is required' },
                      pattern: {
                        value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                        message: 'Invalid email format',
                      },
                    }}
                    render={({ field }) => (
                      <BaseTextField
                        id="email"
                        name="email"
                        label="Email"
                        type="email"
                        value={field.value}
                        onChange={field.onChange}
                        errors={errors}
                        required={true}
                      />
                    )}
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <Controller
                    name="customer.dateOfBirth"
                    control={control}
                    rules={{
                      required: { value: true, message: 'Date of birth is required' },
                    }}
                    render={({ field }) => (
                      <BaseTextField
                        id="dateOfBirth"
                        name="dateOfBirth"
                        label="Date of Birth"
                        type="date"
                        value={field.value}
                        onChange={field.onChange}
                        errors={errors}
                        required={true}
                        InputLabelProps={{ shrink: true }}
                      />
                    )}
                  />
                </Grid>

                <Grid item xs={12}>
                  <Box>
                    <label style={{ display: 'block', marginBottom: 4, fontSize: '0.875rem', color: 'rgba(0,0,0,0.6)' }}>
                      Phone Number
                    </label>
                    <Controller
                      name="customer.phoneNumber.completeNumber"
                      control={control}
                      render={({ field }) => (
                        <PhoneInput
                          value={field.value}
                          onChange={field.onChange}
                          errors={errors}
                        />
                      )}
                    />
                  </Box>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Controller
                    name="customer.address.description"
                    control={control}
                    rules={{
                      required: { value: true, message: 'Address is required' },
                      maxLength: { value: 500, message: 'Max 500 characters' },
                    }}
                    render={({ field }) => (
                      <BaseTextField
                        id="address"
                        name="address"
                        label="Address"
                        multiline
                        rows={3}
                        value={field.value}
                        onChange={field.onChange}
                        errors={errors}
                        required={true}
                      />
                    )}
                  />
                </Grid>

                <Grid item xs={12} sm={3}>
                  <Controller
                    name="unit"
                    control={control}
                    rules={{
                      maxLength: { value: 20, message: 'Max 20 characters' },
                    }}
                    render={({ field }) => (
                      <BaseTextField
                        id="unit"
                        name="unit"
                        label="Unit/Apt (Optional)"
                        value={field.value}
                        onChange={field.onChange}
                        errors={errors}
                        required={false}
                      />
                    )}
                  />
                </Grid>
              </Grid>
            </TabPanel>

            {/* Tab Panel - Meal Plan Details */}
            {/* FUNCTIONALITY: Display all meal plans for selection and configuration */}
            {/* - Users can select predefined meal plans from dropdown */}
            {/* - Toggle delivery days for each meal plan */}
            {/* - Add/remove multiple meal plans for single subscription */}
            <TabPanel value={activeTab} index={1}>
              <Typography variant="h6" sx={{ mb: 2 }}>Meal Plan Details</Typography>

              {fields.map((field, index) => (
                <Box
                  key={field.id}
                  sx={{
                    p: 2,
                    mb: 2,
                    border: '1px solid #E0E0E0',
                    borderRadius: '10px',
                    position: 'relative',
                  }}
                >
                  {fields.length > 1 && (
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                      <Typography variant="subtitle2" fontWeight={500} color="primary">
                        Meal Plan {index + 1}
                      </Typography>
                      <Button
                        size="small"
                        color="error"
                        onClick={() => remove(index)}
                        startIcon={<DeleteIcon />}
                      >
                        Remove
                      </Button>
                    </Box>
                  )}

                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      <Controller
                        name={`mealPlans.${index}`}
                        control={control}
                        rules={{ required: 'Meal plan is required' }}
                        render={({ field: controllerField }) => (
                          <FormControl fullWidth>
                            <InputLabel>Select Meal Plan *</InputLabel>
                            <Select
                              label="Select Meal Plan *"
                              value={controllerField.value?.id || ''}
                              onChange={(e) => {
                                const selectedPlan = MOCK_MEAL_PLANS.find(mp => mp.id === e.target.value);
                                if (selectedPlan) {
                                  controllerField.onChange({
                                    id: selectedPlan.id,
                                    name: selectedPlan.name,
                                    items: selectedPlan.items,
                                    days: selectedPlan.days,
                                  });
                                }
                              }}
                              error={!!errors?.mealPlans?.[index]?.message}
                            >
                              {MOCK_MEAL_PLANS.map((plan) => (
                                <MenuItem key={plan.id} value={plan.id}>
                                  {plan.name} - ${plan.price}/delivery
                                </MenuItem>
                              ))}
                            </Select>
                            {errors?.mealPlans?.[index] && (
                              <FormHelperText error>
                                {errors.mealPlans[index].message}
                              </FormHelperText>
                            )}
                          </FormControl>
                        )}
                      />
                    </Grid>

                    {planCategory !== SUBSCRIPTION.TYPE.ON_DEMAND.LABEL && (
                      <Grid item xs={12}>
                        <Box
                          sx={{
                            border: '1px solid rgba(0,0,0,0.23)',
                            borderRadius: 1,
                            p: 2,
                          }}
                        >
                          <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: 'block' }}>
                            Meals/Day *
                          </Typography>
                          <Controller
                            name={`mealPlans.${index}.days`}
                            control={control}
                            rules={{
                              validate: (value) => {
                                const total = Object.values(value || {}).reduce((sum, v) => sum + v, 0);
                                return total > 0 || 'Select at least one delivery day';
                              },
                            }}
                            render={({ field }) => (
                              <ToggleDays field={field} disabled={false} />
                            )}
                          />
                          {errors?.mealPlans?.[index]?.days && (
                            <FormHelperText error>
                              {errors.mealPlans[index].days.message}
                            </FormHelperText>
                          )}
                        </Box>
                      </Grid>
                    )}
                  </Grid>
                </Box>
              ))}

              <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button
                  variant="outlined"
                  startIcon={<AddIcon />}
                  onClick={() => append({
                    id: null,
                    name: '',
                    items: [],
                    days: MOCK_SETTINGS.deliveryDays,
                  })}
                  sx={{
                    borderColor: '#008080',
                    color: '#008080',
                    '&:hover': {
                      borderColor: '#006666',
                      backgroundColor: 'rgba(0,128,128,0.04)',
                    },
                  }}
                >
                  Add Meal Plan
                </Button>
              </Box>
            </TabPanel>

            {/* Tab Panel - Subscription Details */}
            {/* FUNCTIONALITY: Configure subscription type, duration, and delivery settings */}
            {/* - Select subscription category (Scheduled/On-Demand) */}
            {/* - Choose plan type and frequency (Weekly/Bi-weekly/Monthly/Custom) */}
            {/* - Set start/end dates and total deliveries */}
            {/* - Mark subscriptions as trial if needed */}
            <TabPanel value={activeTab} index={2}>
              <Typography variant="h6" sx={{ mb: 2 }}>Subscription Details</Typography>

              <Grid container spacing={3}>
                <Grid item xs={12} sm={6} md={3}>
                  <Controller
                    name="plan.category"
                    control={control}
                    rules={{ required: 'Category is required' }}
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>Subscription Category *</InputLabel>
                        <Select
                          label="Subscription Category *"
                          value={field.value}
                          onChange={(e) => {
                            field.onChange(e.target.value);
                            // Reset type when category changes
                            if (e.target.value === SUBSCRIPTION.TYPE.SCHEDULED.LABEL) {
                              setValue('plan.type', SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS.WEEKLY);
                            } else {
                              setValue('plan.type', SUBSCRIPTION.TYPE.ON_DEMAND.OPTIONS.WITHOUT_END_DATE);
                            }
                          }}
                        >
                          <MenuItem value={SUBSCRIPTION.TYPE.SCHEDULED.LABEL}>Scheduled</MenuItem>
                          <MenuItem value={SUBSCRIPTION.TYPE.ON_DEMAND.LABEL}>On Demand</MenuItem>
                        </Select>
                      </FormControl>
                    )}
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <Controller
                    name="plan.type"
                    control={control}
                    rules={{ required: 'Plan type is required' }}
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>Plan Type *</InputLabel>
                        <Select
                          label="Plan Type *"
                          value={field.value}
                          onChange={field.onChange}
                        >
                          {planCategory === SUBSCRIPTION.TYPE.SCHEDULED.LABEL ? (
                            Object.values(SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS).map((option) => (
                              <MenuItem key={option} value={option}>{option}</MenuItem>
                            ))
                          ) : (
                            <>
                              <MenuItem value={SUBSCRIPTION.TYPE.ON_DEMAND.OPTIONS.WITH_END_DATE}>
                                With End Date
                              </MenuItem>
                              <MenuItem value={SUBSCRIPTION.TYPE.ON_DEMAND.OPTIONS.WITHOUT_END_DATE}>
                                Without End Date
                              </MenuItem>
                            </>
                          )}
                        </Select>
                      </FormControl>
                    )}
                  />
                </Grid>

                {planType !== SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS.CUSTOM &&
                  planType !== SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS.SINGLE &&
                  planCategory !== SUBSCRIPTION.TYPE.ON_DEMAND.LABEL && (
                    <Grid item xs={12} sm={6} md={3}>
                      <Controller
                        name="plan.count"
                        control={control}
                        rules={{
                          required: 'Count is required',
                          min: { value: 1, message: 'Must be at least 1' },
                        }}
                        render={({ field }) => (
                          <BaseTextField
                            id="planCount"
                            name="plan.count"
                            label={`Total ${planType === SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS.WEEKLY ? 'Weeks' : planType === SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS.BIWEEKLY ? 'Bi-Weeks' : 'Months'}`}
                            type="number"
                            value={field.value}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                            errors={errors}
                          />
                        )}
                      />
                    </Grid>
                  )}

                {planType === SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS.CUSTOM &&
                  planCategory === SUBSCRIPTION.TYPE.SCHEDULED.LABEL && (
                    <Grid item xs={12} sm={6} md={3}>
                      <Controller
                        name="customPlanType"
                        control={control}
                        render={({ field }) => (
                          <ToggleButtonGroup
                            fullWidth
                            size="small"
                            value={field.value}
                            exclusive
                            onChange={(e, val) => val && field.onChange(val)}
                          >
                            {Object.values(SUBSCRIPTION.TYPE.SCHEDULED.CUSTOM_OPTIONS).map((option) => (
                              <ToggleButton
                                key={option}
                                value={option}
                                sx={{
                                  '&.Mui-selected': {
                                    backgroundColor: '#008080',
                                    color: 'white',
                                    '&:hover': { backgroundColor: '#006666' },
                                  },
                                }}
                              >
                                {option}
                              </ToggleButton>
                            ))}
                          </ToggleButtonGroup>
                        )}
                      />
                    </Grid>
                  )}

                {planCategory === SUBSCRIPTION.TYPE.SCHEDULED.LABEL && (
                  <Grid item xs={12} sm={6} md={3}>
                    <Controller
                      name="isTrial"
                      control={control}
                      render={({ field }) => (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <FormControlLabel
                            control={
                              <Checkbox
                                checked={field.value || false}
                                onChange={field.onChange}
                                sx={{
                                  color: '#008080',
                                  '&.Mui-checked': { color: '#008080' },
                                }}
                              />
                            }
                            label="Mark as Trial"
                          />
                          {field.value && (
                            <Tooltip title="Trial subscriptions won't auto-renew">
                              <WarningAmberIcon sx={{ color: 'warning.main', fontSize: 20 }} />
                            </Tooltip>
                          )}
                        </Box>
                      )}
                    />
                  </Grid>
                )}

                <Grid item xs={12} sm={6} md={3}>
                  <Controller
                    name="startDate"
                    control={control}
                    rules={{ required: 'Start date is required' }}
                    render={({ field }) => (
                      <SimpleDatePicker
                        id="startDate"
                        name="startDate"
                        label="Start Date"
                        value={field.value}
                        onChange={field.onChange}
                        errors={errors}
                        required
                      />
                    )}
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <Controller
                    name="endDate"
                    control={control}
                    rules={{
                      required: planType === SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS.CUSTOM ||
                        planType === SUBSCRIPTION.TYPE.ON_DEMAND.OPTIONS.WITH_END_DATE
                        ? 'End date is required'
                        : false,
                    }}
                    render={({ field }) => (
                      <SimpleDatePicker
                        id="endDate"
                        name="endDate"
                        label="End Date"
                        value={field.value}
                        onChange={field.onChange}
                        disabled={
                          customPlanType === SUBSCRIPTION.TYPE.SCHEDULED.CUSTOM_OPTIONS.BY_DELIVERIES ||
                          (planType !== SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS.CUSTOM &&
                            planType !== SUBSCRIPTION.TYPE.ON_DEMAND.OPTIONS.WITH_END_DATE)
                        }
                        errors={errors}
                        required={
                          planType === SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS.CUSTOM ||
                          planType === SUBSCRIPTION.TYPE.ON_DEMAND.OPTIONS.WITH_END_DATE
                        }
                      />
                    )}
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <Controller
                    name="plan.totalDeliveries"
                    control={control}
                    rules={{
                      required: 'Total deliveries is required',
                      min: { value: 0, message: 'Must be 0 or more' },
                    }}
                    render={({ field }) => (
                      <BaseTextField
                        id="totalDeliveries"
                        name="plan.totalDeliveries"
                        label="Total Deliveries"
                        type="number"
                        value={field.value}
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        disabled={
                          customPlanType === SUBSCRIPTION.TYPE.SCHEDULED.CUSTOM_OPTIONS.BY_END_DATE ||
                          (planType !== SUBSCRIPTION.TYPE.SCHEDULED.OPTIONS.CUSTOM &&
                            planType !== SUBSCRIPTION.TYPE.ON_DEMAND.OPTIONS.WITHOUT_END_DATE &&
                            planType !== SUBSCRIPTION.TYPE.ON_DEMAND.OPTIONS.WITH_END_DATE)
                        }
                        errors={errors}
                      />
                    )}
                  />
                </Grid>
              </Grid>
            </TabPanel>

            {/* Tab Panel - Payment Details */}
            {/* FUNCTIONALITY: Manage payment information and transaction details */}
            {/* - Set payment status (Paid/Unpaid/Partially Paid) */}
            {/* - Enter payment amount with system-calculated price suggestion */}
            {/* - Track paid amount for partial payments */}
            {/* - Select payment mode and record reference ID */}
            <TabPanel value={activeTab} index={3}>
              <Typography variant="h6" sx={{ mb: 2 }}>Payment Details</Typography>

              <Grid container spacing={3}>
                <Grid item xs={12} sm={6} md={3}>
                  <Controller
                    name="payment.status"
                    control={control}
                    rules={{ required: 'Payment status is required' }}
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>Payment Status *</InputLabel>
                        <Select
                          label="Payment Status *"
                          value={field.value}
                          onChange={field.onChange}
                        >
                          <MenuItem value={PAYMENT_STATUS.PAID}>Paid</MenuItem>
                          <MenuItem value={PAYMENT_STATUS.UNPAID}>Unpaid</MenuItem>
                          <MenuItem value={PAYMENT_STATUS.PARTIALLY_PAID}>Partially Paid</MenuItem>
                        </Select>
                      </FormControl>
                    )}
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <Controller
                    name="payment.amount"
                    control={control}
                    rules={{
                      required: 'Amount is required',
                      pattern: { value: /^[0-9]*\.?[0-9]+$/, message: 'Must be a number' },
                    }}
                    render={({ field }) => (
                      <Box>
                        <BaseTextField
                          id="paymentAmount"
                          name="payment.amount"
                          label="Amount"
                          type="number"
                          value={field.value}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          startAdornment={MOCK_SETTINGS.currency}
                          errors={errors}
                          helperText={
                            systemCalculatedPrice > 0 && field.value != systemCalculatedPrice
                              ? `Suggested: ${MOCK_SETTINGS.currency}${systemCalculatedPrice.toFixed(2)}`
                              : ''
                          }
                        />
                        {systemCalculatedPrice > 0 && field.value != systemCalculatedPrice && (
                          <Button
                            size="small"
                            onClick={() => field.onChange(systemCalculatedPrice)}
                            sx={{ mt: 0.5, color: '#008080', textTransform: 'none' }}
                          >
                            Apply suggested price
                          </Button>
                        )}
                      </Box>
                    )}
                  />
                </Grid>

                {watch('payment.status') === PAYMENT_STATUS.PARTIALLY_PAID && (
                  <Grid item xs={12} sm={6} md={3}>
                    <Controller
                      name="payment.paidAmount"
                      control={control}
                      rules={{
                        required: 'Paid amount is required',
                        max: { value: planAmount, message: 'Cannot exceed total amount' },
                      }}
                      render={({ field }) => (
                        <BaseTextField
                          id="paidAmount"
                          name="payment.paidAmount"
                          label="Paid Amount"
                          type="number"
                          value={field.value}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          startAdornment={MOCK_SETTINGS.currency}
                          errors={errors}
                          helperText={
                            field.value
                              ? `Remaining: ${MOCK_SETTINGS.currency}${(planAmount - field.value).toFixed(2)}`
                              : ''
                          }
                        />
                      )}
                    />
                  </Grid>
                )}

                <Grid item xs={12} sm={6} md={3}>
                  <Controller
                    name="payment.date"
                    control={control}
                    render={({ field }) => (
                      <SimpleDatePicker
                        id="paymentDate"
                        name="payment.date"
                        label={watch('payment.status') === PAYMENT_STATUS.PAID ? 'Payment Date *' : 'Expected Payment Date *'}
                        value={field.value}
                        onChange={field.onChange}
                        errors={errors}
                        required={true}
                      />
                    )}
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <Controller
                    name="payment.mode"
                    control={control}
                    rules={{ required: 'Payment mode is required' }}
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>Payment Mode *</InputLabel>
                        <Select
                          label="Payment Mode *"
                          value={field.value}
                          onChange={field.onChange}
                        >
                          {Object.values(PAYMENT_MODE).map((mode) => (
                            <MenuItem key={mode} value={mode}>{mode}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    )}
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={6}>
                  <Controller
                    name="payment.referenceId"
                    control={control}
                    render={({ field }) => (
                      <BaseTextField
                        id="referenceId"
                        name="payment.referenceId"
                        label="Reference ID *"
                        value={field.value}
                        onChange={field.onChange}
                        errors={errors}
                        required={true}
                      />
                    )}
                  />
                </Grid>
              </Grid>
            </TabPanel>

            {/* Tab Panel - Instructions */}
            {/* FUNCTIONALITY: Store operational instructions for fulfillment and admin notes */}
            {/* - Packing instructions for kitchen/packing team */}
            {/* - General admin notes for internal reference */}
            {/* - Both fields support long-form text (up to 5000 characters) */}
            <TabPanel value={activeTab} index={4}>
              <Typography variant="h6" sx={{ mb: 3 }}>Instructions</Typography>
              <Grid container spacing={3}>
                <Grid item xs={12} sm={6}>
                  <Controller
                    name="packingInstructions"
                    control={control}
                    rules={{
                      maxLength: { value: 5000, message: 'Max 5000 characters' },
                    }}
                    render={({ field }) => (
                      <BaseTextField
                        id="packingInstructions"
                        name="packingInstructions"
                        label="Packing Team Instructions"
                        multiline
                        rows={5}
                        value={field.value}
                        onChange={field.onChange}
                        errors={errors}
                        required={false}
                      />
                    )}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Controller
                    name="adminNotes"
                    control={control}
                    rules={{
                      maxLength: { value: 5000, message: 'Max 5000 characters' },
                    }}
                    render={({ field }) => (
                      <BaseTextField
                        id="adminNotes"
                        name="adminNotes"
                        label="Notes"
                        multiline
                        rows={5}
                        value={field.value}
                        onChange={field.onChange}
                        errors={errors}
                        required={false}
                      />
                    )}
                  />
                </Grid>
              </Grid>
            </TabPanel>

            {/* ================================================================ */}
            {/* Tab Navigation - Next/Previous Buttons (Modern View Only) */}
            {/* ================================================================ */}
            {/* Purpose: Allow users to navigate between tabs using buttons */}
            {/* Features: */}
            {/* - Previous button: disabled on first tab (index 0) */}
            {/* - Next button: disabled on last tab (index 4) */}
            {/* - No validation blocking: users can freely explore tabs */}
            {/* - Boundary protection: prevents navigation beyond first/last tab */}
            {/* ================================================================ */}
            <Box sx={{ mt: 3, display: "flex", justifyContent: "space-between", gap: 2 }}>
              <Button 
                variant="outlined"
                disabled={activeTab === 0}
                onClick={() => setActiveTab(activeTab - 1)}
                sx={{
                  borderColor: '#008080',
                  color: '#008080',
                  '&:hover:not(:disabled)': {
                    borderColor: '#006666',
                    backgroundColor: 'rgba(0,128,128,0.04)',
                  },
                  '&:disabled': {
                    borderColor: '#CCCCCC',
                    color: '#CCCCCC',
                  }
                }}
              >
                Previous
              </Button>
              
              {/* Tab indicator showing current position */}
              <Typography variant="body2" sx={{ alignSelf: 'center', color: 'text.secondary' }}>
                {activeTab + 1} of 5
              </Typography>
              
              <Button 
                variant="outlined"
                disabled={activeTab === 4}
                onClick={() => setActiveTab(activeTab + 1)}
                sx={{
                  borderColor: '#008080',
                  color: '#008080',
                  '&:hover:not(:disabled)': {
                    borderColor: '#006666',
                    backgroundColor: 'rgba(0,128,128,0.04)',
                  },
                  '&:disabled': {
                    borderColor: '#CCCCCC',
                    color: '#CCCCCC',
                  }
                }}
              >
                Next
              </Button>
            </Box>
          </Box>
        )}

        {/* Submit Button */}
        <Box sx={{ 
          position: 'fixed', 
          bottom: 0, 
          left: 0, 
          right: 0, 
          p: 2, 
          backgroundColor: 'white',
          borderTop: '1px solid #E0E0E0',
          display: 'flex',
          justifyContent: 'center',
          gap: 2,
        }}>
          <Button
            variant="outlined"
            size="large"
            onClick={() => methods.reset()}
            sx={{ minWidth: 150 }}
          >
            Reset
          </Button>
          <Button
            type="submit"
            variant="contained"
            size="large"
            sx={{ 
              minWidth: 150,
              backgroundColor: '#008080',
              '&:hover': { backgroundColor: '#006666' },
            }}
          >
            Save Subscription
          </Button>
        </Box>
      </Box>
    </FormProvider>
  );
}
