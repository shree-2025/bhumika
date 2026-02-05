-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Jan 30, 2026 at 11:36 AM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `bhumikasolar`
--

-- --------------------------------------------------------

--
-- Table structure for table `materials`
--

CREATE TABLE `materials` (
  `name` varchar(200) NOT NULL,
  `category` varchar(80) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `gst` decimal(5,2) NOT NULL DEFAULT 0.00,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `id` int(10) UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `materials`
--

INSERT INTO `materials` (`name`, `category`, `is_active`, `gst`, `created_at`, `id`) VALUES
('MODULES', 'ON - GRID', 1, 5.00, '2026-01-29 18:13:39', 2),
('INVERTERS', 'ON - GRID', 1, 5.00, '2026-01-29 18:13:39', 3),
('SOLAR STRUCTURE IN (KW)', 'ON - GRID', 1, 18.00, '2026-01-29 18:13:39', 4),
('AC CABLE', 'ON - GRID', 1, 18.00, '2026-01-29 18:13:39', 5),
('DC CABLE', 'ON - GRID', 1, 18.00, '2026-01-29 18:13:39', 6),
('EARTHING CABLE', 'ON - GRID', 1, 18.00, '2026-01-29 18:13:39', 7),
('ACDB BOX + DCDB BOX', 'ON - GRID', 1, 18.00, '2026-01-29 18:13:39', 8),
('CONDUTE', 'ON - GRID', 1, 18.00, '2026-01-29 18:13:39', 9),
('EARTHING ROD + CHEMICAL', 'ON - GRID', 1, 18.00, '2026-01-29 18:13:39', 10),
('LA', 'ON - GRID', 1, 18.00, '2026-01-29 18:13:39', 11),
('MISCELLINIOUS ITEMS (CABLE TIE, GLAND, CABLE, TAG, LUGS)', 'ON - GRID', 1, 18.00, '2026-01-29 18:13:39', 12),
('NET METER', 'ON - GRID', 1, 18.00, '2026-01-29 18:13:39', 13),
('PIT COVER', 'ON - GRID', 1, 18.00, '2026-01-29 18:13:39', 14),
('INC', 'ON - GRID', 1, 18.00, '2026-01-29 18:13:39', 15),
('UPCL', 'ON - GRID', 1, 0.00, '2026-01-29 18:13:39', 16),
('CIVIL MATERIAL', 'ON - GRID', 1, 0.00, '2026-01-29 18:13:39', 17),
('TRANSPORT', 'ON - GRID', 1, 0.00, '2026-01-29 18:13:39', 18),
('MODULES', 'OFF GRID', 1, 5.00, '2026-01-30 13:27:20', 34),
('INVERTERS', 'OFF GRID', 1, 5.00, '2026-01-30 13:27:20', 35),
('SOLAR STRUCTURE (KW)', 'OFF GRID', 1, 18.00, '2026-01-30 13:27:20', 36),
('DC CABLE', 'OFF GRID', 1, 18.00, '2026-01-30 13:27:20', 37),
('EARTHING CABLE', 'OFF GRID', 1, 18.00, '2026-01-30 13:27:20', 38),
('DCDB BOX', 'OFF GRID', 1, 18.00, '2026-01-30 13:27:20', 39),
('BATTERY', 'OFF GRID', 1, 5.00, '2026-01-30 13:27:20', 40),
('CONDUTE', 'OFF GRID', 1, 18.00, '2026-01-30 15:58:09', 41),
('EARTHING ROD + CHEMICAL', 'OFF GRID', 1, 18.00, '2026-01-30 13:27:20', 42),
('LA', 'OFF GRID', 1, 18.00, '2026-01-30 13:27:20', 43),
('MISCELLANEOUS ITEMS (CABLE TIE, GLAND, CABLE, TAG, LUGS)', 'OFF GRID', 1, 18.00, '2026-01-30 13:27:20', 44),
('PIT COVER', 'OFF GRID', 1, 18.00, '2026-01-30 13:27:20', 45),
('INC', 'OFF GRID', 1, 18.00, '2026-01-30 13:27:20', 46),
('CIVIL MATERIAL', 'OFF GRID', 1, 0.00, '2026-01-30 13:27:20', 47),
('TRANSPORT', 'OFF GRID', 1, 0.00, '2026-01-30 13:27:20', 48);

-- --------------------------------------------------------

--
-- Table structure for table `material_options`
--

CREATE TABLE `material_options` (
  `name` varchar(120) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `price` decimal(12,2) DEFAULT NULL,
  `rate_per_watt` decimal(10,2) DEFAULT NULL,
  `id` int(10) UNSIGNED NOT NULL,
  `material_id` int(10) UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `material_options`
--

INSERT INTO `material_options` (`name`, `is_active`, `created_at`, `price`, `rate_per_watt`, `id`, `material_id`) VALUES
('WAAREE TOPCON (DCR) 580W', 1, '2026-01-29 18:16:57', 13920.00, 25.00, 2, 2),
('ADANI BIFACIAL (DCR) 550W', 1, '2026-01-29 18:16:57', 14712.50, 26.75, 3, 2),
('ADANI TOPCON (DCR) 560W', 1, '2026-01-29 18:16:57', 14980.00, 26.75, 4, 2),
('ADANI BIFACIAL (DCR) 540W', 1, '2026-01-29 18:16:57', 14040.00, 26.00, 5, 2),
('ADANI TOPCON (DCR) 580W', 1, '2026-01-29 18:16:57', 15805.00, 27.25, 6, 2),
('ADANI TOPCON (DCR) 570W', 1, '2026-01-29 18:16:57', 15532.50, 27.25, 7, 2),
('JAKSON (DCR) 535W', 1, '2026-01-29 18:16:57', 13722.75, 25.65, 8, 2),
('LUMINIOUS (DCR) 550W', 1, '2026-01-29 18:16:57', 14575.00, 26.50, 9, 2),
('HAVELLS BIFACIAL (DCR) 550W', 1, '2026-01-29 18:16:57', 14025.00, 25.50, 10, 2),
('ADANI TOPCON (DCR) 620W', 1, '2026-01-29 18:16:57', 17050.00, 27.50, 11, 2),
('UTL TOPCon Bi-Facial 575W (DCR)', 1, '2026-01-29 18:16:57', 15720.50, 27.34, 12, 2),
('UTL TOPCon Bi-Facial DCR 525W', 1, '2026-01-29 18:16:57', 14495.25, 27.61, 13, 2),
('UTL TOPCon Bi-Facial (NDCR) 550W', 1, '2026-01-29 18:16:57', 8415.00, 15.30, 14, 2),
('UTL TOPCon Bi-Facial Dual Glass (NDCR) 590W', 1, '2026-01-29 18:16:57', 9198.10, 15.59, 15, 2),
('JAKSON BIFACIAL (NDCR) 550W', 1, '2026-01-29 18:16:57', 8415.00, 15.30, 16, 2),
('INA BIFACIAL (NDCR) 550W', 1, '2026-01-29 18:16:57', 7150.00, 13.00, 17, 2),
('JAKSON TOPCON (NDCR) 585W', 1, '2026-01-29 18:16:57', 9470.00, 16.20, 18, 2),
('HAVELLS TOPCON (NDCR) 590W', 1, '2026-01-29 18:16:57', 9735.00, 16.50, 19, 2),
('HAVELLS GTI2.2 1-PH', 1, '2026-01-29 18:25:28', 17460.00, NULL, 20, 3),
('HAVELLS GTI3.3KT 1-PH', 1, '2026-01-29 18:25:28', 18139.00, NULL, 21, 3),
('HAVELLS GTI4KT 1-PH', 1, '2026-01-29 18:25:28', 26675.00, NULL, 22, 3),
('HAVELLS GTI5 NG 1-PH', 1, '2026-01-29 18:25:28', 31525.00, NULL, 23, 3),
('LIVGUARD INVERTER 5KW', 1, '2026-01-29 18:25:28', NULL, NULL, 24, 3),
('LUMINOUS TIE INVERTER 5KW', 1, '2026-01-29 18:25:28', 28781.00, NULL, 25, 3),
('LUMINOUS GRID TIE INVERTER 4KW', 1, '2026-01-29 18:25:28', 26895.00, NULL, 26, 3),
('V SOLE TIE INVERTER 3KW 1-PH', 1, '2026-01-29 18:25:28', NULL, NULL, 27, 3),
('V SOLE TIE INVERTER 3.6KW', 1, '2026-01-29 18:25:28', 16360.00, NULL, 28, 3),
('WAAREE 3KW GTI SOLAR', 1, '2026-01-29 18:25:28', 16479.00, NULL, 29, 3),
('HAVELLS GTI11000 3-PH', 1, '2026-01-29 18:25:28', 64505.00, NULL, 30, 3),
('HAVELLS 24KT 3-PH', 1, '2026-01-29 18:25:28', 108640.00, NULL, 31, 3),
('HAVELLS GTI5.5TX 3-PH', 1, '2026-01-29 18:25:28', 53835.00, NULL, 32, 3),
('HAVELLS GTI6.6TX 3-PH', 1, '2026-01-29 18:25:28', 55775.00, NULL, 33, 3),
('V SOLE 5KW 3-PH', 1, '2026-01-29 18:25:28', 40800.00, NULL, 34, 3),
('WAAREE 4.6KW GTI SOLAR', 1, '2026-01-29 18:25:28', 26367.00, NULL, 35, 3),
('WAAREE 5KW GTI SOLAR 1-PH', 1, '2026-01-29 18:25:28', 27088.00, NULL, 36, 3),
('WAAREE 5.3KW GTI SOLAR 1-PH', 1, '2026-01-29 18:25:28', 27088.00, NULL, 37, 3),
('WAAREE 6KW GTI SOLAR 1-PH', 1, '2026-01-29 18:25:28', 27809.00, NULL, 38, 3),
('WAAREE 4KW GTI SOLAR 3-PH', 1, '2026-01-29 18:25:28', 42229.00, NULL, 39, 3),
('WAAREE 5KW GTI SOLAR 3-PH', 1, '2026-01-29 18:25:28', 43774.00, NULL, 40, 3),
('WAAREE 6KW GTI SOLAR 3-PH', 1, '2026-01-29 18:25:28', 46040.00, NULL, 41, 3),
('WAAREE 8KW GTI SOLAR 3-PH', 1, '2026-01-29 18:25:28', 48615.00, NULL, 42, 3),
('WAAREE 10KW GTI SOLAR 3-PH', 1, '2026-01-29 18:25:28', 49439.00, NULL, 43, 3),
('SINGLE PHASE', 1, '2026-01-29 18:28:55', 2500.00, NULL, 44, 13),
('THREE PHASE', 1, '2026-01-29 18:28:55', 7500.00, NULL, 45, 13),
('SINGLE PHASE', 1, '2026-01-29 18:38:52', 2200.00, NULL, 46, 8),
('THREE PHASE', 1, '2026-01-29 18:38:52', 5000.00, NULL, 47, 8),
('HAVELLS 4SQMM', 1, '2026-01-29 18:40:02', 94.27, NULL, 48, 5),
('HAVELLS 6SQMM', 1, '2026-01-29 18:40:02', 251.18, NULL, 49, 5),
('HAVELLS 4SQMM', 1, '2026-01-29 18:40:02', 41.00, NULL, 50, 6),
('HAVELLS 6SQMM', 1, '2026-01-29 18:40:02', 65.00, NULL, 51, 6),
('PLAZA 16SQMM', 1, '2026-01-29 18:40:02', 18.80, NULL, 52, 7),
('HAVELLS 10MM SINGLE CORE (COPPER)', 1, '2026-01-29 18:40:02', 139.00, NULL, 53, 7),
('3 KW STRUCTURE', 1, '2026-01-29 18:56:21', 3000.00, NULL, 54, 4),
('25MM 10FT', 1, '2026-01-29 18:56:21', 152.50, NULL, 55, 9),
('2 MTR ROD + 25KG BAG', 1, '2026-01-29 18:56:21', 525.00, NULL, 56, 10),
('1 SET', 1, '2026-01-29 18:56:21', 1100.00, NULL, 57, 11),
('1 SET', 1, '2026-01-29 18:56:21', 1000.00, NULL, 58, 12),
('1 SET', 1, '2026-01-29 18:56:21', 115.00, NULL, 59, 14),
('PAPER WORK CHARGES', 1, '2026-01-29 18:56:21', 3000.00, NULL, 61, 16),
('Option 3', 1, '2026-01-30 11:24:45', 2500.00, NULL, 64, 15),
('Option 4', 1, '2026-01-30 11:24:45', 2500.00, NULL, 65, 15),
('Option 5', 1, '2026-01-30 11:24:45', 2500.00, NULL, 66, 15),
('Option 6', 1, '2026-01-30 11:24:45', 2500.00, NULL, 67, 15),
('Option 7', 1, '2026-01-30 11:24:45', 2500.00, NULL, 68, 15),
('Option 8', 1, '2026-01-30 11:24:45', 2500.00, NULL, 69, 15),
('Option 9', 1, '2026-01-30 11:24:45', 2500.00, NULL, 70, 15),
('Option 10', 1, '2026-01-30 11:24:45', 2500.00, NULL, 71, 15),
('Option 3', 1, '2026-01-30 11:24:45', 500.00, NULL, 72, 17),
('Option 4', 1, '2026-01-30 11:24:45', 500.00, NULL, 73, 17),
('Option 5', 1, '2026-01-30 11:24:45', 500.00, NULL, 74, 17),
('Option 6', 1, '2026-01-30 11:24:45', 500.00, NULL, 75, 17),
('Option 7', 1, '2026-01-30 11:24:45', 500.00, NULL, 76, 17),
('Option 8', 1, '2026-01-30 11:24:45', 500.00, NULL, 77, 17),
('Option 9', 1, '2026-01-30 11:24:45', 500.00, NULL, 78, 17),
('Option 10', 1, '2026-01-30 11:24:45', 500.00, NULL, 79, 17),
('Option 3', 1, '2026-01-30 11:24:45', 1000.00, NULL, 80, 18),
('Option 4', 1, '2026-01-30 11:24:45', 1000.00, NULL, 81, 18),
('Option 5', 1, '2026-01-30 11:24:45', 1000.00, NULL, 82, 18),
('Option 6', 1, '2026-01-30 11:24:45', 1000.00, NULL, 83, 18),
('Option 7', 1, '2026-01-30 11:24:45', 1000.00, NULL, 84, 18),
('Option 8', 1, '2026-01-30 11:24:45', 1000.00, NULL, 85, 18),
('Option 9', 1, '2026-01-30 11:24:45', 1000.00, NULL, 86, 18),
('Option 10', 1, '2026-01-30 11:24:45', 1000.00, NULL, 87, 18),
('3 KW', 1, '2026-01-30 11:29:03', 3000.00, NULL, 88, 4),
('4 KW', 1, '2026-01-30 11:29:03', 3000.00, NULL, 89, 4),
('5 KW', 1, '2026-01-30 11:29:03', 3000.00, NULL, 90, 4),
('6 KW', 1, '2026-01-30 11:29:03', 3000.00, NULL, 91, 4),
('7 KW', 1, '2026-01-30 11:29:03', 3000.00, NULL, 92, 4),
('8 KW', 1, '2026-01-30 11:29:03', 3000.00, NULL, 93, 4),
('9 KW', 1, '2026-01-30 11:29:03', 3000.00, NULL, 94, 4),
('10 KW', 1, '2026-01-30 11:29:03', 3000.00, NULL, 95, 4),
('JAKSON BIFACIAL (NDCR) 550W', 1, '2026-01-30 15:45:02', 8415.00, 15.30, 409, 34),
('INA BIFACIAL (NDCR) 550W', 1, '2026-01-30 15:45:02', 7150.00, 13.00, 410, 34),
('JAKSON TOPCON (NDCR) 585W', 1, '2026-01-30 15:45:02', 9470.00, 16.20, 411, 34),
('UTL TOPCon Bi-Facial (NDCR) 550W', 1, '2026-01-30 15:45:02', 8415.00, 15.30, 412, 34),
('UTL TOPCon Bi-Facial Dual Glass (NDCR) 590W', 1, '2026-01-30 15:45:02', 9198.10, 15.59, 413, 34),
('Luminous 2Kva/24v Eco', 1, '2026-01-30 15:47:47', 16159.00, NULL, 414, 35),
('Luminous 3Kva/36v Eco', 1, '2026-01-30 15:47:47', 23778.00, NULL, 415, 35),
('Luminous 3.5Kva/48v', 1, '2026-01-30 15:47:47', 30701.00, NULL, 416, 35),
('Luminous 5Kva/48v', 1, '2026-01-30 15:47:47', 40666.00, NULL, 417, 35),
('Luminous 6Kva/96v', 1, '2026-01-30 15:47:47', 47247.00, NULL, 418, 35),
('Luminous 7.5Kva/96v Eco', 1, '2026-01-30 15:47:47', 64266.00, NULL, 419, 35),
('Luminous 10.1Kva/120v Eco', 1, '2026-01-30 15:47:47', 82817.00, NULL, 420, 35),
('Option 3', 1, '2026-01-30 15:48:06', 2500.00, NULL, 421, 46),
('Option 4', 1, '2026-01-30 15:48:06', 2500.00, NULL, 422, 46),
('Option 5', 1, '2026-01-30 15:48:06', 2500.00, NULL, 423, 46),
('Option 6', 1, '2026-01-30 15:48:06', 2500.00, NULL, 424, 46),
('Option 7', 1, '2026-01-30 15:48:06', 2500.00, NULL, 425, 46),
('Option 8', 1, '2026-01-30 15:48:06', 2500.00, NULL, 426, 46),
('Option 9', 1, '2026-01-30 15:48:06', 2500.00, NULL, 427, 46),
('Option 10', 1, '2026-01-30 15:48:06', 2500.00, NULL, 428, 46),
('Option 3', 1, '2026-01-30 15:48:06', 500.00, NULL, 429, 47),
('Option 4', 1, '2026-01-30 15:48:06', 500.00, NULL, 430, 47),
('Option 5', 1, '2026-01-30 15:48:06', 500.00, NULL, 431, 47),
('Option 6', 1, '2026-01-30 15:48:06', 500.00, NULL, 432, 47),
('Option 7', 1, '2026-01-30 15:48:06', 500.00, NULL, 433, 47),
('Option 8', 1, '2026-01-30 15:48:06', 500.00, NULL, 434, 47),
('Option 9', 1, '2026-01-30 15:48:06', 500.00, NULL, 435, 47),
('Option 10', 1, '2026-01-30 15:48:06', 500.00, NULL, 436, 47),
('Option 3', 1, '2026-01-30 15:48:06', 1000.00, NULL, 437, 48),
('Option 4', 1, '2026-01-30 15:48:06', 1000.00, NULL, 438, 48),
('Option 5', 1, '2026-01-30 15:48:06', 1000.00, NULL, 439, 48),
('Option 6', 1, '2026-01-30 15:48:06', 1000.00, NULL, 440, 48),
('Option 7', 1, '2026-01-30 15:48:06', 1000.00, NULL, 441, 48),
('Option 8', 1, '2026-01-30 15:48:06', 1000.00, NULL, 442, 48),
('Option 9', 1, '2026-01-30 15:48:06', 1000.00, NULL, 443, 48),
('Option 10', 1, '2026-01-30 15:48:06', 1000.00, NULL, 444, 48),
('Luminous 150Ah / 3 Years', 1, '2026-01-30 15:49:28', 11526.00, NULL, 445, 40),
('Luminous 150Ah / 5 Years', 1, '2026-01-30 15:49:28', 12554.00, NULL, 446, 40),
('Luminous 200Ah / 5 Years', 1, '2026-01-30 15:49:28', 16311.00, NULL, 447, 40),
('PLAZA 16 SQMM', 1, '2026-01-30 15:49:48', 18.80, NULL, 448, 38),
('DCDB Box - Single Phase', 1, '2026-01-30 15:49:59', 1100.00, NULL, 449, 39),
('DCDB Box - Three Phase', 1, '2026-01-30 15:49:59', 2500.00, NULL, 450, 39),
('SINGLE PHASE', 0, '2026-01-30 15:50:08', 2200.00, NULL, 451, 39),
('THREE PHASE', 0, '2026-01-30 15:50:08', 5000.00, NULL, 452, 39),
('2 MTR ROD + 25KG BAG', 0, '2026-01-30 15:51:58', 525.00, NULL, 458, 42),
('1 SET', 0, '2026-01-30 15:51:58', 1100.00, NULL, 459, 43),
('1 SET', 0, '2026-01-30 15:51:58', 1000.00, NULL, 460, 44),
('1 SET', 0, '2026-01-30 15:51:58', 115.00, NULL, 461, 45),
('25MM 10FT', 0, '2026-01-30 15:58:33', 152.50, NULL, 464, 41),
('HAVELLS 4SQMM', 0, '2026-01-30 16:01:45', 41.00, NULL, 465, 37);

-- --------------------------------------------------------

--
-- Table structure for table `projects`
--

CREATE TABLE `projects` (
  `id` int(10) UNSIGNED NOT NULL,
  `customer_name` varchar(150) NOT NULL,
  `city` varchar(100) DEFAULT NULL,
  `mobile` varchar(20) DEFAULT NULL,
  `assigned_team_id` int(10) UNSIGNED DEFAULT NULL,
  `source` varchar(100) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `email` varchar(255) DEFAULT NULL,
  `address` varchar(500) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `projects`
--

INSERT INTO `projects` (`id`, `customer_name`, `city`, `mobile`, `assigned_team_id`, `source`, `created_at`, `updated_at`, `email`, `address`) VALUES
(2, 'Nandgaon peth', 'Amaravati', '1234568954', 1, 'Organic', '2026-01-28 17:35:19', '2026-01-28 17:50:41', NULL, NULL),
(3, 'Project 1', 'Amaravati', '87558987598', 1, 'Reference', '2026-01-28 17:44:41', '2026-01-28 17:50:37', NULL, NULL),
(4, 'Project 2', 'Amravati', '4455215545', 1, 'Indiamart', '2026-01-28 17:48:24', '2026-01-28 17:48:24', NULL, NULL),
(5, 'Project 3', 'Haldwani', '4425265652', 1, 'Indiamart', '2026-01-29 12:13:52', '2026-01-29 12:13:52', NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `quotations`
--

CREATE TABLE `quotations` (
  `id` int(10) UNSIGNED NOT NULL,
  `lead_id` int(10) UNSIGNED NOT NULL,
  `version` int(11) DEFAULT 1,
  `total_amount` decimal(15,2) DEFAULT 0.00,
  `pdf_url` varchar(255) DEFAULT NULL,
  `status` enum('Draft','Shared','Accepted','Rejected') DEFAULT 'Draft',
  `generated_by` int(10) UNSIGNED NOT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `teams`
--

CREATE TABLE `teams` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(150) NOT NULL,
  `city` varchar(100) DEFAULT NULL,
  `state` varchar(100) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `teams`
--

INSERT INTO `teams` (`id`, `name`, `city`, `state`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'Majhi Amravati', 'Amravati', 'Maharashtra', 1, '2026-01-28 16:12:25', '2026-01-28 16:12:25'),
(2, 'Team Nagpur', 'Nagpur', 'Maharashtra', 1, '2026-01-28 16:13:36', '2026-01-28 16:13:36'),
(3, 'Haldwani Team', 'Haldwani', 'Uttrakhand', 1, '2026-01-30 11:13:08', '2026-01-30 11:13:08');

-- --------------------------------------------------------

--
-- Table structure for table `team_members`
--

CREATE TABLE `team_members` (
  `team_id` int(10) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `team_members`
--

INSERT INTO `team_members` (`team_id`, `user_id`, `created_at`) VALUES
(1, 10, '2026-01-29 15:53:28');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` varchar(50) DEFAULT NULL,
  `status` enum('Active','Inactive') DEFAULT 'Active',
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL ON UPDATE current_timestamp(),
  `agent_category` varchar(100) DEFAULT NULL,
  `mobile` varchar(20) DEFAULT NULL,
  `team_id` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `password`, `role`, `status`, `created_at`, `updated_at`, `agent_category`, `mobile`, `team_id`) VALUES
(9, 'System Admin', 'admin@example.com', '$2a$10$P70JDaj9eFWtUSufB14Af.MgDqtCdm0N0a94osU/6hpZYtSnq7iqm', 'admin', 'Active', '2026-01-29 15:34:09', '2026-01-29 15:44:53', NULL, '9870880705', NULL),
(10, 'Prathamesh kothar', 'kothar@gmail.com', '$2a$10$8u6cWMfhzOfHlHPNjelFl.GhtZHYo6/Wim0AAfdmHSqJ39hugGD5O', 'Calling_Team', 'Active', '2026-01-29 15:53:28', NULL, NULL, '8421298578', 1);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `materials`
--
ALTER TABLE `materials`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `new_id` (`id`);

--
-- Indexes for table `material_options`
--
ALTER TABLE `material_options`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `new_id` (`id`),
  ADD KEY `fk_material_options_material` (`material_id`);

--
-- Indexes for table `projects`
--
ALTER TABLE `projects`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_project_mobile` (`mobile`),
  ADD KEY `idx_project_team` (`assigned_team_id`);

--
-- Indexes for table `quotations`
--
ALTER TABLE `quotations`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_quotations_lead` (`lead_id`),
  ADD KEY `fk_quotations_user` (`generated_by`);

--
-- Indexes for table `teams`
--
ALTER TABLE `teams`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_team_name` (`name`);

--
-- Indexes for table `team_members`
--
ALTER TABLE `team_members`
  ADD PRIMARY KEY (`team_id`,`user_id`),
  ADD KEY `idx_team_members_user` (`user_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `materials`
--
ALTER TABLE `materials`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=49;

--
-- AUTO_INCREMENT for table `material_options`
--
ALTER TABLE `material_options`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=466;

--
-- AUTO_INCREMENT for table `projects`
--
ALTER TABLE `projects`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `quotations`
--
ALTER TABLE `quotations`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `teams`
--
ALTER TABLE `teams`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `material_options`
--
ALTER TABLE `material_options`
  ADD CONSTRAINT `fk_material_options_material` FOREIGN KEY (`material_id`) REFERENCES `materials` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `projects`
--
ALTER TABLE `projects`
  ADD CONSTRAINT `fk_projects_team` FOREIGN KEY (`assigned_team_id`) REFERENCES `teams` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `quotations`
--
ALTER TABLE `quotations`
  ADD CONSTRAINT `fk_quotations_lead` FOREIGN KEY (`lead_id`) REFERENCES `leads` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_quotations_user` FOREIGN KEY (`generated_by`) REFERENCES `users` (`id`);

--
-- Constraints for table `team_members`
--
ALTER TABLE `team_members`
  ADD CONSTRAINT `fk_team_members_team` FOREIGN KEY (`team_id`) REFERENCES `teams` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_team_members_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
