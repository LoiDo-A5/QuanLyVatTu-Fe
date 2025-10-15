import React from 'react';
import { FormControl, InputLabel, MenuItem, Select, SelectChangeEvent, Box, Typography } from '@mui/material';
import { reactLocalStorage } from 'reactjs-localstorage';

export type BranchCode = 'CN1' | 'CN2';

interface BranchSelectorProps {
  branch: BranchCode;
  onChange: (branch: BranchCode) => void;
}

const BranchSelector: React.FC<BranchSelectorProps> = ({ branch, onChange }) => {
  const handleChange = (e: SelectChangeEvent<string>) => {
    const value = (e.target.value as BranchCode) || 'CN1';
    try { reactLocalStorage.set('activeBranch', value); } catch (_) {}
    onChange(value);
  };

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 1 }}>
      <Typography variant="body2" color="text.secondary">Chi nhánh:</Typography>
      <FormControl size="small" sx={{ minWidth: 140 }}>
        <InputLabel id="branch-select-label">Chọn chi nhánh</InputLabel>
        <Select
          labelId="branch-select-label"
          id="branch-select"
          value={branch}
          label="Chọn chi nhánh"
          onChange={handleChange}
        >
          <MenuItem value={'CN1'}>CN1</MenuItem>
          <MenuItem value={'CN2'}>CN2</MenuItem>
        </Select>
      </FormControl>
    </Box>
  );
};

export default BranchSelector;
