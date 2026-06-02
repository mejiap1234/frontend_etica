// Para precios (con dos decimales y separadores de miles)
export const formatCurrency = (num) => {
    return Number(num).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
};

// Para cantidades enteras (stock) sin decimales y separadores de miles
export const formatInteger = (num) => {
    return Number(num).toLocaleString('en-US', {
        maximumFractionDigits: 0
    });
};