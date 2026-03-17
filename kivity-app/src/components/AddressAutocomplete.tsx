import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Box,
  TextField,
  Paper,
  List,
  ListItem,
  ListItemText,
  CircularProgress,
  Typography,
  useTheme,
  InputAdornment,
} from '@mui/material';

interface PhotonFeature {
  geometry: { coordinates: [number, number] };
  properties: {
    osm_id: number;
    name?: string;
    housenumber?: string;
    street?: string;
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    country?: string;
    postcode?: string;
  };
}

interface AddressAutocompleteProps {
  value: string;
  onChange: (address: string) => void;
  disabled?: boolean;
}

const DISPLAY_NAME_MAX = 80;

const truncate = (s: string): string =>
  s.length > DISPLAY_NAME_MAX ? s.slice(0, DISPLAY_NAME_MAX) + '\u2026' : s;

const formatPhotonAddress = (p: PhotonFeature['properties']): string => {
  const parts = [
    p.name,
    [p.housenumber, p.street].filter(Boolean).join(' '),
    p.city || p.town || p.village,
    p.state,
    p.country,
  ].filter(Boolean) as string[];
  return parts.join(', ');
};

const AddressAutocomplete: React.FC<AddressAutocompleteProps> = ({ value, onChange, disabled }) => {
  const theme = useTheme();
  const [inputValue, setInputValue] = useState(value);
  const [results, setResults] = useState<PhotonFeature[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [searched, setSearched] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const blurRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync when parent updates value externally (e.g. template applied)
  useEffect(() => {
    setInputValue(value);
  }, [value]);

  const fetchResults = useCallback(async (query: string) => {
    if (query.length < 3) {
      setResults([]);
      setOpen(false);
      setSearched(false);
      return;
    }
    setLoading(true);
    setSearched(false);
    setFetchError(null);
    try {
      const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=5`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Photon ${res.status}: ${res.statusText}`);
      const data: { features: PhotonFeature[] } = await res.json();
      setResults(data.features ?? []);
      setSearched(true);
      setOpen(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setFetchError(msg);
      setResults([]);
      setSearched(true);
      setOpen(true);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const q = e.target.value;
    setInputValue(q);
    onChange(q);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchResults(q), 400);
  };

  const handleSelect = (result: PhotonFeature) => {
    const addr = truncate(formatPhotonAddress(result.properties));
    setInputValue(addr);
    onChange(addr);
    setOpen(false);
    setResults([]);
    setSearched(false);
  };

  const handleBlur = () => {
    blurRef.current = setTimeout(() => setOpen(false), 150);
  };

  const handleFocus = () => {
    if (blurRef.current) clearTimeout(blurRef.current);
    if (results.length > 0 || (searched && inputValue.length >= 3)) setOpen(true);
  };

  return (
    <Box sx={{ position: 'relative', mb: 2 }}>
      <TextField
        fullWidth
        label="Location"
        value={inputValue}
        onChange={handleInputChange}
        onBlur={handleBlur}
        onFocus={handleFocus}
        disabled={disabled}
        helperText="Start typing to search for an address"
        InputProps={{
          endAdornment: loading ? (
            <InputAdornment position="end">
              <CircularProgress size={16} />
            </InputAdornment>
          ) : null,
        }}
        sx={{
          '& .MuiOutlinedInput-root': {
            '& fieldset': { borderColor: theme.palette.divider },
            '&:hover fieldset': { borderColor: theme.palette.text.primary },
            '&.Mui-focused fieldset': { borderColor: theme.palette.primary.main },
            color: theme.palette.text.primary,
            borderRadius: '12px',
          },
          '& .MuiInputLabel-root': {
            color: theme.palette.text.secondary,
            '&.Mui-focused': { color: theme.palette.primary.main },
          },
          '& .MuiFormHelperText-root': {
            color: theme.palette.text.secondary,
            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
          },
          '& .MuiInputBase-input': {
            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
          },
        }}
      />
      {open && (
        <Paper
          elevation={4}
          sx={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            zIndex: 1300,
            maxHeight: 240,
            overflowY: 'auto',
            borderRadius: '8px',
            border: `1px solid ${theme.palette.divider}`,
            backgroundColor: theme.palette.background.paper,
          }}
        >
          {results.length === 0 ? (
            <Typography
              variant="body2"
              sx={{
                p: 2,
                color: fetchError ? theme.palette.error.main : theme.palette.text.secondary,
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
              }}
            >
              {fetchError ? `Search error: ${fetchError}` : 'No results found'}
            </Typography>
          ) : (
            <List dense disablePadding>
              {results.map((result) => (
                <ListItem
                  key={result.properties.osm_id}
                  onMouseDown={() => handleSelect(result)}
                  sx={{
                    cursor: 'pointer',
                    '&:hover': { backgroundColor: theme.palette.action.hover },
                    borderBottom: `1px solid ${theme.palette.divider}`,
                    '&:last-child': { borderBottom: 'none' },
                  }}
                >
                  <ListItemText
                    primary={truncate(formatPhotonAddress(result.properties))}
                    primaryTypographyProps={{
                      variant: 'body2',
                      sx: {
                        color: theme.palette.text.primary,
                        fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                      },
                    }}
                  />
                </ListItem>
              ))}
            </List>
          )}
        </Paper>
      )}
    </Box>
  );
};

export default AddressAutocomplete;
